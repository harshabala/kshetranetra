"""Prometheus metrics scrape endpoint (config-gated, token-protected in production)."""

from __future__ import annotations

from fastapi import APIRouter, Request, Response
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

from app.config import settings

router = APIRouter(tags=["metrics"])


def _metrics_authorized(request: Request) -> bool:
    """Require bearer token when metrics are enabled in production."""
    if not settings.metrics_enabled:
        return False
    if settings.environment != "production":
        return True
    expected = (settings.metrics_scrape_token or "").strip()
    if not expected:
        return False
    auth = request.headers.get("Authorization", "")
    return auth == f"Bearer {expected}"


@router.get("/metrics")
def prometheus_metrics(request: Request) -> Response:
    """Expose Prometheus metrics when METRICS_ENABLED=true."""
    if not settings.metrics_enabled:
        return Response(status_code=404, content="Metrics disabled")
    if not _metrics_authorized(request):
        return Response(status_code=401, content="Unauthorized")
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)