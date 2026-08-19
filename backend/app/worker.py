"""RQ worker entrypoint using the application's safe Redis configuration."""

from __future__ import annotations

import logging
import threading

from app.config import get_redis_url

logger = logging.getLogger(__name__)
RECAP_RECOVERY_INTERVAL_SECONDS = 15


def _recap_recovery_loop(stop_event: threading.Event) -> None:
    from app.services.recap_dispatch_ledger import recover_recap_dispatch_reservations

    while not stop_event.wait(RECAP_RECOVERY_INTERVAL_SECONDS):
        try:
            recover_recap_dispatch_reservations()
        except Exception:
            logger.exception("Autonomous recap outbox recovery failed")


def main() -> None:
    """Run the image/video queue worker against the configured Redis URL."""
    redis_url = get_redis_url()
    if not redis_url:
        raise RuntimeError("Redis queue configuration is required for the worker")

    from redis import Redis
    from rq import Queue, Worker
    from app.services.object_storage import retry_pending_uploads
    from app.services.recap_dispatch_ledger import recover_recap_dispatch_reservations

    connection = Redis.from_url(redis_url)
    queue = Queue("kshetranetra", connection=connection)
    retry_pending_uploads()
    recover_recap_dispatch_reservations()
    stop_event = threading.Event()
    recovery_thread = threading.Thread(
        target=_recap_recovery_loop,
        args=(stop_event,),
        name="recap-outbox-recovery",
        daemon=True,
    )
    recovery_thread.start()
    try:
        Worker([queue], connection=connection).work()
    finally:
        stop_event.set()
        recovery_thread.join(timeout=2)


if __name__ == "__main__":
    main()
