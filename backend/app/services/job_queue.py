"""Config-gated background job dispatch.

When ``REDIS_URL`` is set, image/video generation jobs are enqueued via RQ.
Otherwise callers fall back to FastAPI ``BackgroundTasks`` (or an async thread
when no task runner is available, e.g. WebSocket handlers).
"""

from __future__ import annotations

import asyncio
import contextlib
import fcntl
import logging
import os
import secrets
import threading
import time
from datetime import datetime, timedelta, timezone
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
LOCAL_RECAP_CLAIM_LOCK_FILENAME = ".recap-dispatch-claim.lock"
_RECAP_CLAIM_RELEASE_SCRIPT = """
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('del', KEYS[1])
end
return 0
"""
_RECAP_CLAIM_RENEW_SCRIPT = """
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('expire', KEYS[1], ARGV[2])
end
return 0
"""


class JobQueueUnavailable(RuntimeError):
    """Raised when a configured RQ queue cannot accept a background job."""


class JobSourceNotPersisted(RuntimeError):
    """Raised so RQ retries a job whose DB source is not visible yet."""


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
    """Return True only when a finished recap has durable status and media."""
    try:
        from app.services.object_storage import ensure_local_media
        from app.services.video_gen import get_recap_status, recap_output_path

        status = get_recap_status(session_id)
        media_path = ensure_local_media(recap_output_path(session_id))
        return status.get("status") == "ready" and media_path.is_file()
    except Exception:
        logger.warning("Unable to validate finished recap result session=%s", session_id, exc_info=True)
        return False


def _recap_claim_key(session_id: UUID) -> str:
    return f"kshetranetra:recap:claim:{session_id}"


def _local_recap_claim_path(session_id: UUID):
    from app.services.video_gen import session_dir

    return session_dir(session_id) / LOCAL_RECAP_CLAIM_FILENAME


@contextlib.contextmanager
def _local_recap_claim_lock(session_id: UUID):
    """Serialize local claim compare-and-set operations across processes."""
    path = _local_recap_claim_path(session_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    lock_path = path.parent / LOCAL_RECAP_CLAIM_LOCK_FILENAME
    with lock_path.open("a+", encoding="utf-8") as lock_file:
        fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
        try:
            yield path
        finally:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def _new_recap_claim_token() -> str:
    return secrets.token_urlsafe(32)


def _read_local_claim_token(path) -> str | None:
    try:
        return path.read_text(encoding="utf-8")
    except (FileNotFoundError, OSError):
        return None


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


def claim_recap_dispatch(session_id: UUID) -> str | None:
    """Atomically claim dispatch and return a fencing token."""
    claim_token = _new_recap_claim_token()
    if not _redis_url():
        with _local_recap_claim_lock(session_id) as path:
            if path.exists() and not _remove_stale_local_claim(path):
                return None
            try:
                fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o660)
            except FileExistsError:
                return None
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(claim_token)
                handle.flush()
                os.fsync(handle.fileno())
            return claim_token
    queue = _get_queue()
    if queue is None:
        return None
    claimed = bool(
        queue.connection.set(
            _recap_claim_key(session_id),
            claim_token,
            nx=True,
            ex=RECAP_CLAIM_TTL_SECONDS,
        )
    )
    return claim_token if claimed else None


def recap_dispatch_claimed(session_id: UUID, owner_token: str | None = None) -> bool:
    if not _redis_url():
        with _local_recap_claim_lock(session_id) as path:
            try:
                if time.time() - path.stat().st_mtime >= RECAP_CLAIM_TTL_SECONDS:
                    path.unlink()
                    return False
                current_token = _read_local_claim_token(path)
                return owner_token is None or current_token == owner_token
            except FileNotFoundError:
                return False
    queue = _get_queue()
    if queue is None:
        return False
    current_token = queue.connection.get(_recap_claim_key(session_id))
    return bool(current_token) and (owner_token is None or current_token == owner_token)


def release_recap_dispatch(session_id: UUID, owner_token: str | None = None) -> bool:
    if not _redis_url():
        if not owner_token:
            return False
        with _local_recap_claim_lock(session_id) as path:
            if _read_local_claim_token(path) != owner_token:
                return False
            try:
                path.unlink()
                return True
            except FileNotFoundError:
                return False

    queue = _get_queue()
    if queue is None or not owner_token:
        return False
    return bool(
        queue.connection.eval(
            _RECAP_CLAIM_RELEASE_SCRIPT,
            1,
            _recap_claim_key(session_id),
            owner_token,
        )
    )


def renew_recap_dispatch(session_id: UUID, owner_token: str | None = None) -> bool:
    """Renew the active local or Redis lease while a recap is generating."""
    if not owner_token:
        return False
    if not _redis_url():
        with _local_recap_claim_lock(session_id) as path:
            if _remove_stale_local_claim(path):
                return False
            try:
                if _read_local_claim_token(path) != owner_token:
                    return False
                os.utime(path, None)
                return True
            except FileNotFoundError:
                return False
    queue = _get_queue()
    if queue is None:
        return False
    return bool(
        queue.connection.eval(
            _RECAP_CLAIM_RENEW_SCRIPT,
            1,
            _recap_claim_key(session_id),
            owner_token,
            RECAP_CLAIM_TTL_SECONDS,
        )
    )


def start_recap_dispatch_heartbeat(
    session_id: UUID,
    owner_token: str | None,
) -> Callable[[], None]:
    """Keep a recap claim alive until the worker calls the returned stopper."""
    stop_event = threading.Event()

    def heartbeat() -> None:
        while not stop_event.wait(RECAP_CLAIM_HEARTBEAT_SECONDS):
            try:
                renew_recap_dispatch(session_id, owner_token)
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


def current_rq_retry_metadata() -> dict | None:
    """Return retry-window metadata for the currently executing RQ job."""
    try:
        from rq import get_current_job
    except ImportError:
        return None

    job = get_current_job()
    if job is None:
        return None
    retries_left = getattr(job, "retries_left", None)
    if retries_left is None:
        return None
    retries_left = max(int(retries_left), 0)
    # The current attempt has already failed. The retry RQ is about to
    # schedule therefore consumes one remaining retry.
    scheduled_retries_left = max(retries_left - 1, 0)
    retry_count = max(RQ_RETRY_MAX - scheduled_retries_left, 0)
    next_retry_at = getattr(job, "next_run_at", None) or getattr(job, "scheduled_at", None)
    if next_retry_at is not None and hasattr(next_retry_at, "isoformat"):
        next_retry_at = next_retry_at.isoformat()
    elif next_retry_at is not None:
        next_retry_at = str(next_retry_at)
    elif retries_left:
        # RQ chooses its retry interval before decrementing retries_left.
        interval_index = min(
            max(RQ_RETRY_MAX - retries_left, 0),
            len(RQ_RETRY_INTERVAL_SECONDS) - 1,
        )
        next_retry_at = (
            datetime.now(timezone.utc)
            + timedelta(
                seconds=RQ_RETRY_INTERVAL_SECONDS[interval_index]
            )
        ).isoformat()

    return {
        "retry_pending": retries_left > 0,
        "retry_count": retry_count,
        "retry_max": RQ_RETRY_MAX,
        "retries_left": scheduled_retries_left,
        "next_retry_at": next_retry_at,
    }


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


def _record_scene_job_failure(session_id: UUID, scene: Scene, error_code: str) -> None:
    try:
        from app.services.image_gen import _set_image_status

        for request in scene.visuals.image_requests:
            _set_image_status(session_id, scene.turn, request.slot, "failed")
    except Exception:
        logger.warning(
            "Unable to record scene image job failure session=%s error=%s",
            session_id,
            error_code,
            exc_info=True,
        )


def _record_recap_job_failure(session_id: UUID, error_code: str) -> None:
    try:
        from app.services.video_gen import _save_recap_status, get_recap_status

        status = get_recap_status(session_id)
        retry = current_rq_retry_metadata()
        retry_pending = bool(
            status.get("status") == "retry_pending"
            or (retry and retry.get("retry_pending"))
        )
        status.update(
            {
                "status": "retry_pending" if retry_pending else "failed",
                "error": error_code,
                "failed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        if retry:
            status["retry"] = retry
        _save_recap_status(session_id, status)
    except Exception:
        logger.warning(
            "Unable to record recap job failure session=%s error=%s",
            session_id,
            error_code,
            exc_info=True,
        )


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
    session_uuid = UUID(session_id)
    try:
        if not _wait_for_persisted_scene(session_uuid, scene.turn):
            _record_scene_job_failure(session_uuid, scene, "source_not_persisted")
            raise JobSourceNotPersisted(
                f"scene source was not persisted for session={session_id} turn={scene.turn}"
            )
        generate_scene_images(
            session_uuid,
            scene,
            UUID(user_id) if user_id else None,
        )
    except JobSourceNotPersisted:
        _record_scene_job_failure(session_uuid, scene, "source_not_persisted")
        raise
    except Exception:
        _record_scene_job_failure(session_uuid, scene, "worker_failed")
        raise


def rq_generate_session_recap(
    session_id: str,
    scenes_dicts: list[dict],
    claim_token: str | None = None,
) -> None:
    from app.services.video_gen import generate_session_recap

    scenes = [Scene.model_validate(item) for item in scenes_dicts]
    session_uuid = UUID(session_id)
    try:
        if not _wait_for_persisted_recap(
            session_uuid,
            {scene.turn for scene in scenes},
        ):
            _record_recap_job_failure(session_uuid, "source_not_persisted")
            raise JobSourceNotPersisted(
                f"recap source was not persisted for session={session_id}"
            )
        generate_session_recap(session_uuid, scenes, claim_token)
    except JobSourceNotPersisted:
        _record_recap_job_failure(session_uuid, "source_not_persisted")
        raise
    except Exception:
        _record_recap_job_failure(session_uuid, "worker_failed")
        raise
    finally:
        try:
            release_recap_dispatch(session_uuid, claim_token)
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
    claim_token: str | None = None,
    background_tasks: BackgroundTasks | None = None,
) -> str:
    """Queue recap video generation (RQ when configured, else inline)."""
    return enqueue_job(
        rq_generate_session_recap,
        str(session_id),
        [scene.model_dump(mode="json") for scene in scenes],
        claim_token,
        background_tasks=background_tasks,
        job_timeout=1800,
        job_id=recap_job_id(session_id),
    )
