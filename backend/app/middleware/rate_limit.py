"""Rate limiting with Redis (multi-instance) or in-memory fallback."""

from __future__ import annotations

import os
import time
from collections import defaultdict
from threading import Lock

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

# path prefix -> max requests per window
AUTH_PATHS = (
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
    "/api/auth/resend-verification",
)
CLIENT_LOGS_PATH = "/api/client-logs"
DEFAULT_WINDOW_SEC = 60

try:
    import redis.asyncio as aioredis
except ImportError:
    aioredis = None  # type: ignore[assignment,misc]

REDIS_URL = os.getenv("REDIS_URL")
_redis_client: aioredis.Redis | None = None


def _get_redis() -> aioredis.Redis | None:
    global _redis_client
    if aioredis is None or not REDIS_URL:
        return None
    if _redis_client is None:
        _redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)
    return _redis_client


class InMemoryRateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, list[float]] = defaultdict(list)
        self._lock = Lock()

    def allow(self, key: str, limit: int, window_sec: int = DEFAULT_WINDOW_SEC) -> bool:
        now = time.time()
        cutoff = now - window_sec
        with self._lock:
            bucket = [t for t in self._hits[key] if t > cutoff]
            if len(bucket) >= limit:
                self._hits[key] = bucket
                return False
            bucket.append(now)
            self._hits[key] = bucket
            return True


_memory_limiter = InMemoryRateLimiter()


class RateLimiter:
    """Unified limiter: Redis when REDIS_URL is set, else in-memory (single process)."""

    async def allow(self, key: str, limit: int, window_sec: int = DEFAULT_WINDOW_SEC) -> bool:
        redis = _get_redis()
        if redis is not None:
            count = await redis.incr(key)
            if count == 1:
                await redis.expire(key, window_sec)
            return count <= limit
        return _memory_limiter.allow(key, limit, window_sec)


_limiter = RateLimiter()


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, auth_limit_per_minute: int = 20, api_limit_per_minute: int = 300):
        super().__init__(app)
        self.auth_limit = auth_limit_per_minute
        self.api_limit = api_limit_per_minute

    def _client_key(self, request: Request) -> str:
        client_host = request.client.host if request.client else "unknown"
        forwarded = request.headers.get("X-Forwarded-For")
        
        if forwarded:
            trusted_proxies = os.getenv("TRUSTED_PROXIES", "")
            if not trusted_proxies or client_host in [p.strip() for p in trusted_proxies.split(",")]:
                return forwarded.split(",")[0].strip()
        
        return client_host

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        key_base = self._client_key(request)

        if path in AUTH_PATHS and request.method == "POST":
            if not await _limiter.allow(f"auth:{key_base}", self.auth_limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many authentication attempts. Try again later."},
                    headers={"Retry-After": "60"},
                )

        if path == CLIENT_LOGS_PATH and request.method == "POST":
            if not await _limiter.allow(f"client_logs:{key_base}", min(self.api_limit, 60)):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded."},
                    headers={"Retry-After": "60"},
                )

        if path.startswith("/api/") and not path.startswith("/api/health"):
            if not await _limiter.allow(f"api:{key_base}", self.api_limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded."},
                    headers={"Retry-After": "60"},
                )

        return await call_next(request)