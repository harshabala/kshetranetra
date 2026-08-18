"""RQ worker entrypoint using the application's safe Redis configuration."""

from __future__ import annotations

from app.config import get_redis_url


def main() -> None:
    """Run the image/video queue worker against the configured Redis URL."""
    redis_url = get_redis_url()
    if not redis_url:
        raise RuntimeError("Redis queue configuration is required for the worker")

    from redis import Redis
    from rq import Queue, Worker

    connection = Redis.from_url(redis_url)
    queue = Queue("kshetranetra", connection=connection)
    Worker([queue], connection=connection).work()


if __name__ == "__main__":
    main()
