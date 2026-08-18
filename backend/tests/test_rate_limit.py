"""Tests for Redis-backed rate-limit failure behavior."""

import asyncio
from unittest.mock import AsyncMock

import pytest
from starlette.requests import Request
from starlette.responses import PlainTextResponse


def _request(path: str = "/api/example", headers: list[tuple[str, str]] | None = None) -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode(),
            "query_string": b"",
            "headers": [(key.encode(), value.encode()) for key, value in (headers or [])],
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

    monkeypatch.setattr("app.config.settings.redis_url", "redis://:secret@redis:6379/0")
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

    monkeypatch.setattr("app.config.settings.redis_url", "redis://:secret@redis:6379/0")
    monkeypatch.setattr(rate_limit, "REDIS_OPERATION_TIMEOUT_SECONDS", 0.01)
    monkeypatch.setattr(rate_limit, "_get_redis", lambda: HangingRedis())

    middleware = rate_limit.RateLimitMiddleware(object())

    async def call_next(_request):
        return PlainTextResponse("ok")

    response = await middleware.dispatch(_request(), call_next)

    assert response.status_code == 503


@pytest.mark.asyncio
@pytest.mark.parametrize("path", ["/api/livez", "/api/readyz"])
async def test_health_probes_bypass_rate_limiting(monkeypatch, path):
    """Health probes must remain available when the API limiter is exhausted."""
    from app.middleware import rate_limit

    limiter = AsyncMock(side_effect=AssertionError("health probe was rate limited"))
    monkeypatch.setattr(rate_limit, "_limiter", limiter)
    middleware = rate_limit.RateLimitMiddleware(object())

    async def call_next(_request):
        return PlainTextResponse("ok")

    response = await middleware.dispatch(_request(path), call_next)

    assert response.status_code == 200
    limiter.assert_not_awaited()


def test_forwarded_for_is_ignored_without_explicit_proxy_trust(monkeypatch):
    """An untrusted client must not spoof its rate-limit identity."""
    from app.middleware import rate_limit

    monkeypatch.delenv("TRUSTED_PROXIES", raising=False)
    middleware = rate_limit.RateLimitMiddleware(object())

    assert middleware._client_key(
        _request(headers=[("x-forwarded-for", "203.0.113.10")])
    ) == "127.0.0.1"


def test_forwarded_for_is_used_only_for_explicitly_trusted_client(monkeypatch):
    from app.middleware import rate_limit

    monkeypatch.setenv("TRUSTED_PROXIES", "127.0.0.1")
    middleware = rate_limit.RateLimitMiddleware(object())

    assert middleware._client_key(
        _request(headers=[("x-forwarded-for", "203.0.113.10")])
    ) == "203.0.113.10"


@pytest.mark.asyncio
async def test_expire_failure_removes_new_rate_limit_key(monkeypatch):
    """A failed expiry must not leave a permanent Redis counter behind."""
    from app.middleware import rate_limit

    class ExpireFailingRedis:
        def __init__(self):
            self.deleted = []

        async def incr(self, _key):
            return 1

        async def expire(self, _key, _window):
            raise ConnectionError("expire unavailable")

        async def delete(self, key):
            self.deleted.append(key)

    redis = ExpireFailingRedis()
    monkeypatch.setattr("app.config.settings.redis_url", "redis://:secret@redis:6379/0")
    monkeypatch.setattr(rate_limit, "_get_redis", lambda: redis)

    with pytest.raises(rate_limit.RedisRateLimitUnavailable, match="unavailable"):
        await rate_limit._limiter.allow("api:127.0.0.1", 10)

    assert redis.deleted == ["api:127.0.0.1"]
