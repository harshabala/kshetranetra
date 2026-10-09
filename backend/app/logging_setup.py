"""Configure application logging (JSON in production)."""

from __future__ import annotations

import json
import logging
import re
import sys
import threading
from collections import deque
from datetime import datetime, timezone

_RING_BUFFER_CAPACITY = 500
_ring_buffer_handler: RingBufferHandler | None = None


class JsonLogFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if hasattr(record, "request_id"):
            payload["request_id"] = record.request_id
        if hasattr(record, "correlation_id"):
            payload["correlation_id"] = record.correlation_id
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


class RequestContextLogFilter(logging.Filter):
    """Inject request/correlation IDs from contextvars when not set on the record."""

    def filter(self, record: logging.LogRecord) -> bool:
        from app.middleware.request_context import get_correlation_id, get_request_id

        if not hasattr(record, "request_id"):
            request_id = get_request_id()
            if request_id:
                record.request_id = request_id
        if not hasattr(record, "correlation_id"):
            correlation_id = get_correlation_id()
            if correlation_id:
                record.correlation_id = correlation_id
        return True


_SECRET_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    # Query-string / form secrets, e.g. WebSocket handshakes "?token=<jwt>".
    (
        re.compile(
            r"(?i)\b(token|access_token|api_key|apikey|key|password|secret)=([^&\s\"']+)"
        ),
        r"\1=[REDACTED]",
    ),
    (re.compile(r"(?i)\b(bearer)\s+[A-Za-z0-9._~+/=-]{8,}"), r"\1 [REDACTED]"),
    # Bare JWTs and common provider key shapes.
    (re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}"), "[REDACTED_JWT]"),
    (re.compile(r"\b(sk|rk|pk)-[A-Za-z0-9_-]{12,}"), "[REDACTED_KEY]"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{20,}"), "[REDACTED_KEY]"),
)


def redact_secrets(text: str) -> str:
    for pattern, replacement in _SECRET_PATTERNS:
        text = pattern.sub(replacement, text)
    return text


class SecretRedactionFilter(logging.Filter):
    """Scrub tokens and API keys from log records before any handler sees them.

    WebSocket auth passes the JWT as ``?token=``, which uvicorn logs verbatim
    on connect; provider errors can echo keys. Rendering the message once and
    replacing it keeps formatting while guaranteeing redaction.
    """

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            rendered = record.getMessage()
        except Exception:
            return True
        redacted = redact_secrets(rendered)
        if redacted != rendered:
            record.msg = redacted
            record.args = ()
        return True


class RingBufferHandler(logging.Handler):
    """Keep the most recent formatted log lines in memory for admin inspection."""

    def __init__(self, capacity: int = _RING_BUFFER_CAPACITY) -> None:
        super().__init__()
        self._buffer: deque[str] = deque(maxlen=capacity)
        self._lock = threading.Lock()

    def emit(self, record: logging.LogRecord) -> None:
        try:
            msg = self.format(record)
            with self._lock:
                self._buffer.append(msg)
        except Exception:
            self.handleError(record)

    def get_lines(self) -> list[str]:
        with self._lock:
            return list(self._buffer)


def get_recent_logs() -> list[str]:
    """Return recent formatted log lines from the in-memory ring buffer."""
    if _ring_buffer_handler is None:
        return []
    return _ring_buffer_handler.get_lines()


def configure_logging(level: str = "INFO", environment: str = "development") -> None:
    global _ring_buffer_handler

    root = logging.getLogger()
    root.handlers.clear()
    handler = logging.StreamHandler(sys.stdout)
    if environment.lower() in ("production", "staging"):
        formatter: logging.Formatter = JsonLogFormatter()
    else:
        formatter = logging.Formatter(
            "%(asctime)s %(levelname)s [%(name)s] %(message)s"
        )
    redaction = SecretRedactionFilter()
    handler.setFormatter(formatter)
    handler.addFilter(redaction)
    handler.addFilter(RequestContextLogFilter())
    root.addHandler(handler)

    ring_handler = RingBufferHandler()
    ring_handler.setFormatter(formatter)
    ring_handler.addFilter(redaction)
    ring_handler.addFilter(RequestContextLogFilter())
    root.addHandler(ring_handler)
    _ring_buffer_handler = ring_handler

    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    # uvicorn installs its own handlers; filter at the logger so its records
    # (including WebSocket handshake lines with ?token=) are scrubbed too.
    for name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        uvicorn_logger = logging.getLogger(name)
        if not any(isinstance(f, SecretRedactionFilter) for f in uvicorn_logger.filters):
            uvicorn_logger.addFilter(redaction)