"""Phase 7: health metadata, rate limiting, security headers."""

from app.middleware.rate_limit import InMemoryRateLimiter


def test_health_includes_database(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] in ("online", "degraded")
    assert body["database"] in ("connected", "disconnected")
    assert "version" in body
    assert "environment" in body


def test_security_headers_on_api(client):
    response = client.get("/api/health")
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert "X-Request-ID" in response.headers


def test_in_memory_rate_limiter_blocks_excess():
    limiter = InMemoryRateLimiter()
    key = "test-key"
    assert all(limiter.allow(key, limit=3, window_sec=60) for _ in range(3))
    assert limiter.allow(key, limit=3, window_sec=60) is False


def test_auth_rate_limit_when_enabled(client, monkeypatch):
    """Rate limit middleware is off under TESTING; verify limiter logic separately."""
    monkeypatch.delenv("TESTING", raising=False)
    from app.middleware.rate_limit import _limiter

    _limiter._hits.clear()
    limiter = InMemoryRateLimiter()
    key = "auth:127.0.0.1"
    for _ in range(5):
        assert limiter.allow(key, limit=5, window_sec=60)
    assert limiter.allow(key, limit=5, window_sec=60) is False