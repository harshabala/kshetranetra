"""RQ worker entrypoint using the application's safe Redis configuration."""

from __future__ import annotations

import logging
import threading

from app.config import get_redis_url

logger = logging.getLogger(__name__)
RECAP_RECOVERY_INTERVAL_SECONDS = 15


def _recap_recovery_loop(stop_event: threading.Event) -> None:
    from app.services.recap_dispatch_ledger import recover_recap_dispatch_reservations

    while not stop_event.is_set():
        try:
            recover_recap_dispatch_reservations()
        except Exception:
            logger.exception("Autonomous recap outbox recovery failed")
        stop_event.wait(RECAP_RECOVERY_INTERVAL_SECONDS)


def start_recap_recovery_supervisor() -> tuple[threading.Event, threading.Thread]:
    """Start durable recap recovery for both Redis and no-Redis runtimes."""
    stop_event = threading.Event()
    thread = threading.Thread(
        target=_recap_recovery_loop,
        args=(stop_event,),
        name="recap-outbox-recovery",
        daemon=True,
    )
    thread.start()
    return stop_event, thread


def main() -> None:
    """Run the image/video queue worker against the configured Redis URL."""
    redis_url = get_redis_url()
    if not redis_url:
        stop_event, recovery_thread = start_recap_recovery_supervisor()
        logger.warning("Redis is disabled; running local recap recovery supervisor")
        try:
            while not stop_event.wait(RECAP_RECOVERY_INTERVAL_SECONDS):
                pass
        except KeyboardInterrupt:
            logger.info("Stopping local recap recovery supervisor")
        finally:
            stop_event.set()
            recovery_thread.join(timeout=2)
        return

    from redis import Redis
    from rq import Queue, Worker
    from app.services.object_storage import retry_pending_uploads

    connection = Redis.from_url(redis_url)
    queue = Queue("kshetranetra", connection=connection)
    retry_pending_uploads()
    stop_event, recovery_thread = start_recap_recovery_supervisor()
    try:
        Worker([queue], connection=connection).work(with_scheduler=True)
    finally:
        stop_event.set()
        recovery_thread.join(timeout=2)


if __name__ == "__main__":
    main()
