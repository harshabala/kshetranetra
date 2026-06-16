"""Request/correlation IDs, access logging, and HTTP metrics."""

from __future__ import annotations

import logging
import re
import time
import uuid
from contextvars import ContextVar

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.config import settings

logger = logging.getLogger("app.access")

_request_id_var: ContextVar[str | None] = ContextVar("request_id", default=None)
_correlation_id_var: ContextVar[str | None] = ContextVar("correlation_id", default=None)

_UUID_PATH_SEGMENT = re.compile(
    r"/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}",
    re.I,
)


def get_request_id() -> str | None:
    return _request_id_var.get()


def get_correlation_id() -> str | None:
    return _correlation_id_var.get()


def get_log_context() -> dict[str, str]:
    """Return request/correlation IDs for structured log `extra` fields."""
    context: dict[str, str] = {}
    request_id = get_request_id()
    correlation_id = get_correlation_id()
    if request_id:
        context["request_id"] = request_id
    if correlation_id:
        context["correlation_id"] = correlation_id
    return context


def normalize_metrics_path(path: str) -> str:
    """Collapse UUID path segments to keep Prometheus cardinality bounded."""
    return _UUID_PATH_SEGMENT.sub("/{id}", path)


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        correlation_id = (
            request.headers.get("X-Correlation-ID")
            or request.headers.get("X-Request-ID")
            or request_id
        )
        request.state.request_id = request_id
        request.state.correlation_id = correlation_id

        request_token = _request_id_var.set(request_id)
        correlation_token = _correlation_id_var.set(correlation_id)
        start = time.perf_counter()
        try:
            response = await call_next(request)
        finally:
            _correlation_id_var.reset(correlation_token)
            _request_id_var.reset(request_token)

        elapsed_ms = (time.perf_counter() - start) * 1000
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Correlation-ID"] = correlation_id

        path = request.url.path
        if settings.metrics_enabled and not path.startswith(("/api/health", "/api/metrics", "/api/livez", "/api/readyz")):
            from app.metrics import record_http_request

            record_http_request(
                method=request.method,
                path=normalize_metrics_path(path),
                status=response.status_code,
                duration_seconds=elapsed_ms / 1000.0,
            )

        if not path.startswith("/api/health"):
            logger.info(
                "%s %s %s %.1fms",
                request.method,
                path,
                response.status_code,
                elapsed_ms,
                extra={
                    "request_id": request_id,
                    "correlation_id": correlation_id,
                },
            )
        return response