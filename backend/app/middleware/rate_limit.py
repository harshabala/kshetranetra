"""Rate limiting with Redis (multi-instance) or in-memory fallback."""

from __future__ import annotations

import asyncio
import logging
import os
import re
import time
from collections import defaultdict
from threading import Lock

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.config import get_redis_url

logger = logging.getLogger(__name__)

# path prefix -> max requests per window
AUTH_PATHS = (
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
    "/api/auth/resend-verification",
)
CLIENT_LOGS_PATH = "/api/client-logs"
# POST routes that spend LLM / media provider budget. They get a tight
# per-user burst limit on top of the per-IP API limit and the daily caps.
LLM_COST_PATHS = (
    re.compile(r"^/api/wargame/start$"),
    re.compile(r"^/api/wargame/[^/]+/decide(?:/stream)?$"),
    re.compile(r"^/api/wargame/[^/]+/recap$"),
    re.compile(r"^/api/runs/[^/]+/chat$"),
    re.compile(r"^/api/batch-runs$"),
)


def is_llm_cost_path(path: str) -> bool:
    return any(pattern.match(path) for pattern in LLM_COST_PATHS)


def _token_subject(request: Request) -> str | None:
    """Best-effort JWT subject for per-user keys (signature verified, no DB)."""
    token = request.cookies.get("kshetra_token")
    if not token:
        authorization = request.headers.get("Authorization", "")
        scheme, _, credentials = authorization.partition(" ")
        if scheme.lower() == "bearer" and credentials:
            token = credentials.strip()
    if not token:
        return None
    from app.services.auth_service import AuthService

    payload = AuthService.decode_access_token(token)
    subject = payload.get("sub") if payload else None
    return str(subject) if subject else None


async def allow_llm_action(subject_key: str, limit_per_minute: int) -> bool:
    """Shared per-user LLM burst limiter for HTTP middleware and WebSockets."""
    return await _limiter.allow(f"llm:{subject_key}", limit_per_minute)
DEFAULT_WINDOW_SEC = 60

try:
    import redis.asyncio as aioredis
except ImportError:
    aioredis = None  # type: ignore[assignment,misc]

_redis_client: aioredis.Redis | None = None
REDIS_OPERATION_TIMEOUT_SECONDS = 1.0
RATE_LIMIT_SCRIPT = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then
    local expiry = redis.pcall('EXPIRE', KEYS[1], ARGV[1])
    if type(expiry) == 'table' and expiry.err then
        redis.call('DEL', KEYS[1])
        return redis.error_reply(expiry.err)
    end
    if expiry ~= 1 then
        redis.call('DEL', KEYS[1])
        return redis.error_reply('failed to set rate-limit expiry')
    end
end
return count
"""


class RedisRateLimitUnavailable(RuntimeError):
    """Raised when configured Redis cannot serve a rate-limit operation."""


def _redis_url() -> str:
    return get_redis_url()


def _get_redis() -> aioredis.Redis | None:
    global _redis_client
    redis_url = _redis_url()
    if aioredis is None or not redis_url:
        return None
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            redis_url,
            decode_responses=True,
            socket_connect_timeout=REDIS_OPERATION_TIMEOUT_SECONDS,
            socket_timeout=REDIS_OPERATION_TIMEOUT_SECONDS,
        )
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
        if not _redis_url():
            return _memory_limiter.allow(key, limit, window_sec)

        try:
            redis = _get_redis()
            if redis is None:
                raise RedisRateLimitUnavailable("Redis client is not available")
            return await asyncio.wait_for(
                self._allow_with_redis(redis, key, limit, window_sec),
                timeout=REDIS_OPERATION_TIMEOUT_SECONDS,
            )
        except RedisRateLimitUnavailable as exc:
            logger.warning("Redis rate limiter unavailable: %s", exc)
            raise
        except asyncio.TimeoutError as exc:
            _reset_redis()
            logger.warning("Redis rate limiter timed out")
            raise RedisRateLimitUnavailable("Redis rate limiter timed out") from exc
        except Exception as exc:
            _reset_redis()
            logger.warning("Redis rate limiter unavailable: %s", exc)
            raise RedisRateLimitUnavailable("Redis rate limiter is unavailable") from exc

    @staticmethod
    async def _allow_with_redis(redis, key: str, limit: int, window_sec: int) -> bool:
        count = await redis.eval(RATE_LIMIT_SCRIPT, 1, key, window_sec)
        return int(count) <= limit


def _reset_redis() -> None:
    global _redis_client
    _redis_client = None


_limiter = RateLimiter()


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(
        self,
        app,
        auth_limit_per_minute: int = 20,
        api_limit_per_minute: int = 300,
        llm_limit_per_minute: int = 12,
    ):
        super().__init__(app)
        self.auth_limit = auth_limit_per_minute
        self.api_limit = api_limit_per_minute
        self.llm_limit = llm_limit_per_minute

    def _client_key(self, request: Request) -> str:
        client_host = request.client.host if request.client else "unknown"
        # On Fly.io every request arrives from the Fly proxy, which sets
        # Fly-Client-IP to the real client address. Without this all clients
        # would share one bucket, so a single brute-forcer could exhaust the
        # auth limit for everyone (including the deploy smoke login).
        if os.getenv("TRUST_FLY_CLIENT_IP", "").lower() == "true":
            fly_client_ip = request.headers.get("Fly-Client-IP", "").strip()
            if fly_client_ip:
                return fly_client_ip
        forwarded = request.headers.get("X-Forwarded-For")
        
        if forwarded:
            trusted_proxies = os.getenv("TRUSTED_PROXIES", "")
            if client_host in {p.strip() for p in trusted_proxies.split(",") if p.strip()}:
                return forwarded.split(",")[0].strip()
        
        return client_host

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        key_base = self._client_key(request)

        try:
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

            if request.method == "POST" and is_llm_cost_path(path):
                subject = _token_subject(request)
                llm_key = f"user:{subject}" if subject else f"ip:{key_base}"
                if not await allow_llm_action(llm_key, self.llm_limit):
                    return JSONResponse(
                        status_code=429,
                        content={
                            "detail": "Too many AI actions in a short time. Wait a minute and retry."
                        },
                        headers={"Retry-After": "60"},
                    )

            if (
                path.startswith("/api/")
                and not path.startswith("/api/health")
                and path not in {"/api/livez", "/api/readyz"}
            ):
                if not await _limiter.allow(f"api:{key_base}", self.api_limit):
                    return JSONResponse(
                        status_code=429,
                        content={"detail": "Rate limit exceeded."},
                        headers={"Retry-After": "60"},
                    )
        except RedisRateLimitUnavailable:
            return JSONResponse(
                status_code=503,
                content={"detail": "Rate limiter unavailable; retry shortly."},
                headers={"Retry-After": "5"},
            )

        return await call_next(request)
