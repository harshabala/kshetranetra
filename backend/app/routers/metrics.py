"""Prometheus metrics scrape endpoint (config-gated)."""

from __future__ import annotations

from fastapi import APIRouter, Response
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

from app.config import settings

router = APIRouter(tags=["metrics"])


@router.get("/metrics")
def prometheus_metrics() -> Response:
    """Expose Prometheus metrics when METRICS_ENABLED=true."""
    if not settings.metrics_enabled:
        return Response(status_code=404, content="Metrics disabled")
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)