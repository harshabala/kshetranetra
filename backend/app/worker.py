"""RQ worker entrypoint using the application's safe Redis configuration."""

from __future__ import annotations

import logging
from app.config import get_redis_url
from app.services.recap_recovery import (
    RECAP_RECOVERY_INTERVAL_SECONDS,
    start_recap_recovery_supervisor,
    stop_recap_recovery_supervisor,
)

logger = logging.getLogger(__name__)
def main() -> None:
    """Run the image/video queue worker against the configured Redis URL."""
    redis_url = get_redis_url()
    if not redis_url:
        logger.warning(
            "Redis is disabled; API runtime owns the local recap recovery supervisor"
        )
        return

    from redis import Redis
    from rq import Queue, Worker
    from app.services.object_storage import start_pending_upload_recovery
    from app.services.wargame_telemetry import start_telemetry_outbox_recovery

    connection = Redis.from_url(redis_url)
    queue = Queue("kshetranetra", connection=connection)
    start_pending_upload_recovery()
    start_telemetry_outbox_recovery()
    recovery_handle = start_recap_recovery_supervisor()
    try:
        Worker([queue], connection=connection).work(with_scheduler=True)
    finally:
        stop_recap_recovery_supervisor(recovery_handle)


if __name__ == "__main__":
    main()
