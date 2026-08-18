"""Tests for Redis-backed rate-limit failure behavior."""

import asyncio

import pytest
from starlette.requests import Request
from starlette.responses import PlainTextResponse


def _request(path: str = "/api/example") -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode(),
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 8000),
            "server": ("testserver", 80),
            "root_path": "",
        }
    )


@pytest.mark.asyncio
async def test_rate_limit_middleware_returns_clear_503_when_redis_fails(monkeypatch):
    """A Redis outage must not escape middleware as an unhandled exception."""
    from app.middleware import rate_limit

    class BrokenRedis:
        async def incr(self, _key):
            raise ConnectionError("redis unavailable")

        async def expire(self, _key, _window):
            raise AssertionError("expire should not run after incr failure")

    monkeypatch.setenv("REDIS_URL", "redis://:secret@redis:6379/0")
    monkeypatch.setattr(rate_limit, "_get_redis", lambda: BrokenRedis())

    middleware = rate_limit.RateLimitMiddleware(object())

    async def call_next(_request):
        return PlainTextResponse("ok")

    response = await middleware.dispatch(_request(), call_next)

    assert response.status_code == 503
    assert "rate limiter unavailable" in response.body.decode().lower()


@pytest.mark.asyncio
async def test_rate_limit_middleware_bounds_a_hanging_redis_operation(monkeypatch):
    """A hung Redis operation must be cut off instead of hanging the request."""
    from app.middleware import rate_limit

    class HangingRedis:
        async def incr(self, _key):
            await asyncio.sleep(5)

        async def expire(self, _key, _window):
            return True

    monkeypatch.setenv("REDIS_URL", "redis://:secret@redis:6379/0")
    monkeypatch.setattr(rate_limit, "REDIS_OPERATION_TIMEOUT_SECONDS", 0.01)
    monkeypatch.setattr(rate_limit, "_get_redis", lambda: HangingRedis())

    middleware = rate_limit.RateLimitMiddleware(object())

    async def call_next(_request):
        return PlainTextResponse("ok")

    response = await middleware.dispatch(_request(), call_next)

    assert response.status_code == 503
