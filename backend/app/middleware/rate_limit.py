"""Simple in-memory rate limiting for auth and anonymous abuse protection."""

from __future__ import annotations

import time
from collections import defaultdict
from threading import Lock

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

# path prefix -> max requests per window
AUTH_PATHS = ("/api/auth/login", "/api/auth/register")
DEFAULT_WINDOW_SEC = 60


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


_limiter = InMemoryRateLimiter()


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, auth_limit_per_minute: int = 20, api_limit_per_minute: int = 300):
        super().__init__(app)
        self.auth_limit = auth_limit_per_minute
        self.api_limit = api_limit_per_minute

    def _client_key(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        if request.client:
            return request.client.host
        return "unknown"

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        key_base = self._client_key(request)

        if path in AUTH_PATHS and request.method == "POST":
            if not _limiter.allow(f"auth:{key_base}", self.auth_limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many authentication attempts. Try again later."},
                    headers={"Retry-After": "60"},
                )

        if path.startswith("/api/") and not path.startswith("/api/health"):
            if not _limiter.allow(f"api:{key_base}", self.api_limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded."},
                    headers={"Retry-After": "60"},
                )

        return await call_next(request)