"""Prometheus metrics for HTTP and wargame observability."""

from __future__ import annotations

from prometheus_client import Counter, Histogram

HTTP_REQUESTS_TOTAL = Counter(
    "kshetranetra_http_requests_total",
    "Total HTTP requests",
    ["method", "path", "status"],
)

HTTP_REQUEST_LATENCY_SECONDS = Histogram(
    "kshetranetra_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "path"],
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0, 30.0),
)

WARGAME_TURNS_TOTAL = Counter(
    "kshetranetra_wargame_turns_total",
    "Wargame turns resolved (start + decide)",
    ["action"],
)


def record_http_request(*, method: str, path: str, status: int, duration_seconds: float) -> None:
    HTTP_REQUESTS_TOTAL.labels(method=method, path=path, status=str(status)).inc()
    HTTP_REQUEST_LATENCY_SECONDS.labels(method=method, path=path).observe(duration_seconds)


def record_wargame_turn(action: str) -> None:
    """Record a wargame turn. action is 'start' or 'decide'."""
    WARGAME_TURNS_TOTAL.labels(action=action).inc()