"""Config-gated background job dispatch.

When ``REDIS_URL`` is set, image/video generation jobs are enqueued via RQ.
Otherwise callers fall back to FastAPI ``BackgroundTasks`` (or an async thread
when no task runner is available, e.g. WebSocket handlers).
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Callable
from uuid import UUID

from fastapi import BackgroundTasks

from app.config import get_redis_url
from app.schemas.wargame import Scene

logger = logging.getLogger(__name__)

_queue = None
_queue_url: str | None = None
REDIS_SOCKET_TIMEOUT_SECONDS = 1.0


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
                    logger.info("Reusing existing RQ job id=%s func=%s", job_id, func.__name__)
                    return f"rq-existing:{existing_job.id}"
            enqueue_kwargs = {"job_timeout": job_timeout}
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


# ---------------------------------------------------------------------------
# RQ worker entrypoints (JSON-serializable args only)
# ---------------------------------------------------------------------------


def rq_generate_scene_images(
    session_id: str,
    scene_dict: dict,
    user_id: str | None = None,
) -> None:
    from app.services.image_gen import generate_scene_images

    generate_scene_images(
        UUID(session_id),
        Scene.model_validate(scene_dict),
        UUID(user_id) if user_id else None,
    )


def rq_generate_session_recap(session_id: str, scenes_dicts: list[dict]) -> None:
    from app.services.video_gen import generate_session_recap

    scenes = [Scene.model_validate(item) for item in scenes_dicts]
    generate_session_recap(UUID(session_id), scenes)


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
    )
