"""Config-gated background job dispatch.

When ``REDIS_URL`` is set, image/video generation jobs are enqueued via RQ.
Otherwise callers fall back to FastAPI ``BackgroundTasks`` (or an async thread
when no task runner is available, e.g. WebSocket handlers).
"""

from __future__ import annotations

import asyncio
import logging
import os
import threading
import time
from typing import Any, Callable
from uuid import UUID

from fastapi import BackgroundTasks

from app.config import get_redis_url
from app.database import SessionLocal
from app.models.game_session import GameSession, GameTurn
from app.schemas.wargame import Scene

logger = logging.getLogger(__name__)

_queue = None
_queue_url: str | None = None
REDIS_SOCKET_TIMEOUT_SECONDS = 1.0
PERSISTENCE_CHECK_ATTEMPTS = 20
PERSISTENCE_CHECK_INTERVAL_SECONDS = 0.25
# A claim only covers the short state-transition/enqueue handoff. The worker
# owns the durable RQ job after enqueue, so a crashed API process must become
# retryable quickly instead of leaving a recap stuck for an hour.
RECAP_CLAIM_TTL_SECONDS = 60
RECAP_CLAIM_HEARTBEAT_SECONDS = 20
RQ_RETRY_MAX = 3
RQ_RETRY_INTERVAL_SECONDS = [30, 120, 300]
RQ_ACTIVE_STATUSES = frozenset(
    {"queued", "started", "deferred", "scheduled"}
)
REUSABLE_RQ_STATUSES = frozenset(
    {*RQ_ACTIVE_STATUSES, "finished"}
)
LOCAL_RECAP_CLAIM_FILENAME = ".recap-dispatch-claim"


class JobQueueUnavailable(RuntimeError):
    """Raised when a configured RQ queue cannot accept a background job."""


def _redact_redis_url(url: str) -> str:
    """Mask credentials in Redis URLs before logging."""
    if "@" not in url:
        return url
    scheme, rest = url.split("://", 1) if "://" in url else ("redis", url)
    if "@" in rest:
        creds, hostpart = rest.rsplit("@", 1)
        if ":" in creds:
            user = creds.split(":", 1)[0]
            return f"{scheme}://{user}:***@{hostpart}"
        return f"{scheme}://***@{hostpart}"
    return url


def _redis_url() -> str:
    return get_redis_url()


def is_queue_enabled() -> bool:
    """Return True when a Redis-backed RQ queue is configured."""
    return bool(_redis_url())


def ensure_queue_available() -> None:
    """Fail fast when configured Redis cannot serve the RQ worker boundary."""
    if not is_queue_enabled():
        return

    queue = _get_queue()
    if queue is None:
        raise JobQueueUnavailable("RQ queue unavailable; job was not scheduled")
    try:
        queue.connection.ping()
    except Exception as exc:
        _reset_queue()
        logger.exception("RQ queue health check failed")
        raise JobQueueUnavailable("RQ queue unavailable; job was not scheduled") from exc


def _get_queue():
    global _queue, _queue_url
    redis_url = _redis_url()
    if _queue is not None and _queue_url == redis_url:
        return _queue
    _queue = None
    _queue_url = None
    if not redis_url:
        return None
    try:
        from redis import Redis
        from rq import Queue

        connection = Redis.from_url(
            redis_url,
            socket_connect_timeout=REDIS_SOCKET_TIMEOUT_SECONDS,
            socket_timeout=REDIS_SOCKET_TIMEOUT_SECONDS,
        )
        _queue = Queue("kshetranetra", connection=connection)
        _queue_url = redis_url
        return _queue
    except Exception:
        logger.exception(
            "Failed to initialize RQ queue (REDIS_URL=%s)",
            _redact_redis_url(redis_url),
        )
        raise JobQueueUnavailable(
            "RQ queue unavailable; job was not scheduled"
        ) from None


def _reset_queue() -> None:
    global _queue, _queue_url
    _queue = None
    _queue_url = None


def _normalized_job_status(job) -> str | None:
    try:
        status = job.get_status(refresh=True)
    except Exception as exc:
        logger.warning("Unable to inspect existing RQ job status: %s", exc)
        return None
    status = getattr(status, "value", status)
    return str(status).lower().rsplit(".", 1)[-1]


def recap_job_id(session_id: UUID) -> str:
    return f"wargame-session-recap:{session_id}"


def recap_result_is_valid(session_id: UUID) -> bool:
    """Return True only when a finished recap job has a usable local result."""
    try:
        from app.services.video_gen import get_recap_status, recap_output_path

        status = get_recap_status(session_id)
        return status.get("status") == "ready" and recap_output_path(session_id).is_file()
    except Exception:
        logger.warning("Unable to validate finished recap result session=%s", session_id, exc_info=True)
        return False


def _recap_claim_key(session_id: UUID) -> str:
    return f"kshetranetra:recap:claim:{session_id}"


def _local_recap_claim_path(session_id: UUID):
    from app.services.video_gen import session_dir

    return session_dir(session_id) / LOCAL_RECAP_CLAIM_FILENAME


def _remove_stale_local_claim(path) -> bool:
    try:
        if time.time() - path.stat().st_mtime < RECAP_CLAIM_TTL_SECONDS:
            return False
        path.unlink()
        return True
    except FileNotFoundError:
        return True
    except OSError:
        return False


def claim_recap_dispatch(session_id: UUID) -> bool:
    """Atomically claim the right to transition and dispatch one recap job."""
    if not _redis_url():
        path = _local_recap_claim_path(session_id)
        path.parent.mkdir(parents=True, exist_ok=True)
        for _ in range(2):
            try:
                fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o660)
                os.close(fd)
                return True
            except FileExistsError:
                if not _remove_stale_local_claim(path):
                    return False
        return False
    queue = _get_queue()
    if queue is None:
        return True
    return bool(
        queue.connection.set(
            _recap_claim_key(session_id),
            recap_job_id(session_id),
            nx=True,
            ex=RECAP_CLAIM_TTL_SECONDS,
        )
    )


def recap_dispatch_claimed(session_id: UUID) -> bool:
    if not _redis_url():
        path = _local_recap_claim_path(session_id)
        try:
            if time.time() - path.stat().st_mtime >= RECAP_CLAIM_TTL_SECONDS:
                path.unlink()
                return False
            return True
        except FileNotFoundError:
            return False
    queue = _get_queue()
    if queue is None:
        return False
    return bool(queue.connection.get(_recap_claim_key(session_id)))


def release_recap_dispatch(session_id: UUID) -> None:
    if not _redis_url():
        try:
            _local_recap_claim_path(session_id).unlink()
        except FileNotFoundError:
            pass
        return
    queue = _get_queue()
    if queue is not None:
        queue.connection.delete(_recap_claim_key(session_id))


def renew_recap_dispatch(session_id: UUID) -> bool:
    """Renew the active local or Redis lease while a recap is generating."""
    if not _redis_url():
        path = _local_recap_claim_path(session_id)
        try:
            os.utime(path, None)
            return True
        except FileNotFoundError:
            return False
    queue = _get_queue()
    if queue is None:
        return False
    return bool(
        queue.connection.expire(
            _recap_claim_key(session_id), RECAP_CLAIM_TTL_SECONDS
        )
    )


def start_recap_dispatch_heartbeat(session_id: UUID) -> Callable[[], None]:
    """Keep a recap claim alive until the worker calls the returned stopper."""
    stop_event = threading.Event()

    def heartbeat() -> None:
        while not stop_event.wait(RECAP_CLAIM_HEARTBEAT_SECONDS):
            try:
                renew_recap_dispatch(session_id)
            except Exception:
                logger.warning(
                    "Unable to renew recap dispatch lease session=%s",
                    session_id,
                    exc_info=True,
                )

    thread = threading.Thread(
        target=heartbeat,
        name=f"recap-heartbeat-{session_id}",
        daemon=True,
    )
    thread.start()

    def stop() -> None:
        stop_event.set()
        thread.join(timeout=1)

    return stop


def _rq_retry_policy():
    from rq import Retry

    return Retry(max=RQ_RETRY_MAX, interval=list(RQ_RETRY_INTERVAL_SECONDS))


def get_recap_job_status(session_id: UUID) -> str | None:
    if not _redis_url():
        return None
    queue = _get_queue()
    if queue is None:
        return None
    job = queue.fetch_job(recap_job_id(session_id))
    return _normalized_job_status(job) if job is not None else None


def enqueue_job(
    func: Callable[..., Any],
    *args: Any,
    background_tasks: BackgroundTasks | None = None,
    job_timeout: int = 900,
    job_id: str | None = None,
    **kwargs: Any,
) -> str:
    """Dispatch a background job. Returns dispatch mode for observability."""
    if _redis_url():
        queue = _get_queue()
        if queue is None:
            raise JobQueueUnavailable("RQ queue unavailable; job was not scheduled")
        try:
            if job_id:
                existing_job = queue.fetch_job(job_id)
                if existing_job is not None:
                    status = _normalized_job_status(existing_job)
                    finished_reusable = status == "finished" and (
                        not job_id.startswith("wargame-session-recap:")
                        or recap_result_is_valid(UUID(job_id.rsplit(":", 1)[-1]))
                    )
                    if status in RQ_ACTIVE_STATUSES or finished_reusable:
                        logger.info(
                            "Reusing %s RQ job id=%s func=%s",
                            status,
                            job_id,
                            func.__name__,
                        )
                        return f"rq-existing:{existing_job.id}"
                    logger.info(
                        "Requeueing %s RQ job id=%s func=%s",
                        status or "unknown",
                        job_id,
                        func.__name__,
                    )
                    try:
                        existing_job.delete()
                    except Exception:
                        logger.warning(
                            "Unable to remove stale RQ job id=%s before requeue",
                            job_id,
                            exc_info=True,
                        )
            enqueue_kwargs = {
                "job_timeout": job_timeout,
                "retry": _rq_retry_policy(),
            }
            if job_id:
                enqueue_kwargs["job_id"] = job_id
            job = queue.enqueue(func, *args, **kwargs, **enqueue_kwargs)
            logger.info("Enqueued RQ job id=%s func=%s", job.id, func.__name__)
            return f"rq:{job.id}"
        except Exception as exc:
            _reset_queue()
            logger.exception("Failed to enqueue RQ job func=%s", func.__name__)
            raise JobQueueUnavailable("RQ enqueue failed; job was not scheduled") from exc

    if background_tasks is not None:
        background_tasks.add_task(func, *args, **kwargs)
        return "background_tasks"

    try:
        loop = asyncio.get_running_loop()
        loop.create_task(asyncio.to_thread(func, *args, **kwargs))
        return "async_thread"
    except RuntimeError:
        func(*args, **kwargs)
        return "sync"


def cancel_job(dispatch_mode: str | None) -> None:
    """Best-effort cancellation for a job queued before DB commit."""
    if not dispatch_mode or not dispatch_mode.startswith("rq:"):
        return

    job_id = dispatch_mode.removeprefix("rq:")
    try:
        queue = _get_queue()
        if queue is None:
            return
        job = queue.fetch_job(job_id)
        if job is not None:
            job.delete()
            logger.warning("Cancelled RQ job id=%s after DB commit failure", job_id)
    except Exception:
        logger.exception("Failed to cancel RQ job id=%s after DB commit failure", job_id)


def _scene_is_persisted(session_id: UUID, turn_number: int) -> bool:
    db = SessionLocal()
    try:
        session = db.get(GameSession, session_id)
        if session is None:
            return False
        return (
            db.query(GameTurn)
            .filter(
                GameTurn.session_id == session_id,
                GameTurn.turn_number == turn_number,
            )
            .first()
            is not None
        )
    except Exception:
        logger.exception(
            "Unable to verify persisted scene job source session=%s turn=%s",
            session_id,
            turn_number,
        )
        return False
    finally:
        db.close()


def _wait_for_persisted_scene(session_id: UUID, turn_number: int) -> bool:
    for attempt in range(PERSISTENCE_CHECK_ATTEMPTS):
        if _scene_is_persisted(session_id, turn_number):
            return True
        if attempt + 1 < PERSISTENCE_CHECK_ATTEMPTS:
            time.sleep(PERSISTENCE_CHECK_INTERVAL_SECONDS)
    return False


def _recap_sources_are_persisted(session_id: UUID, turn_numbers: set[int]) -> bool:
    db = SessionLocal()
    try:
        session = db.get(GameSession, session_id)
        if session is None or session.status != "complete":
            return False
        persisted_turns = {
            turn_number
            for (turn_number,) in db.query(GameTurn.turn_number)
            .filter(
                GameTurn.session_id == session_id,
                GameTurn.turn_number.in_(turn_numbers),
            )
            .all()
        }
        return persisted_turns == turn_numbers
    except Exception:
        logger.exception("Unable to verify persisted recap source session=%s", session_id)
        return False
    finally:
        db.close()


def _wait_for_persisted_recap(session_id: UUID, turn_numbers: set[int]) -> bool:
    for attempt in range(PERSISTENCE_CHECK_ATTEMPTS):
        if _recap_sources_are_persisted(session_id, turn_numbers):
            return True
        if attempt + 1 < PERSISTENCE_CHECK_ATTEMPTS:
            time.sleep(PERSISTENCE_CHECK_INTERVAL_SECONDS)
    return False


# ---------------------------------------------------------------------------
# RQ worker entrypoints (JSON-serializable args only)
# ---------------------------------------------------------------------------


def rq_generate_scene_images(
    session_id: str,
    scene_dict: dict,
    user_id: str | None = None,
) -> None:
    from app.services.image_gen import generate_scene_images

    scene = Scene.model_validate(scene_dict)
    if not _wait_for_persisted_scene(UUID(session_id), scene.turn):
        logger.warning(
            "Skipping scene image job without persisted source session=%s turn=%s",
            session_id,
            scene.turn,
        )
        return
    generate_scene_images(
        UUID(session_id),
        scene,
        UUID(user_id) if user_id else None,
    )


def rq_generate_session_recap(session_id: str, scenes_dicts: list[dict]) -> None:
    from app.services.video_gen import generate_session_recap

    scenes = [Scene.model_validate(item) for item in scenes_dicts]
    session_uuid = UUID(session_id)
    try:
        if not _wait_for_persisted_recap(
            session_uuid,
            {scene.turn for scene in scenes},
        ):
            logger.warning("Skipping recap job without persisted source session=%s", session_id)
            return
        generate_session_recap(session_uuid, scenes)
    finally:
        try:
            release_recap_dispatch(session_uuid)
        except Exception:
            logger.warning("Unable to release completed recap dispatch claim", exc_info=True)


def enqueue_scene_images(
    session_id: UUID,
    scene: Scene,
    user_id: UUID | None,
    *,
    background_tasks: BackgroundTasks | None = None,
) -> str:
    """Queue scene image generation (RQ when configured, else inline)."""
    return enqueue_job(
        rq_generate_scene_images,
        str(session_id),
        scene.model_dump(mode="json"),
        str(user_id) if user_id else None,
        background_tasks=background_tasks,
        job_id=f"wargame-scene-images:{session_id}:{scene.turn}",
    )


def enqueue_session_recap(
    session_id: UUID,
    scenes: list[Scene],
    *,
    background_tasks: BackgroundTasks | None = None,
) -> str:
    """Queue recap video generation (RQ when configured, else inline)."""
    return enqueue_job(
        rq_generate_session_recap,
        str(session_id),
        [scene.model_dump(mode="json") for scene in scenes],
        background_tasks=background_tasks,
        job_timeout=1800,
        job_id=recap_job_id(session_id),
    )
