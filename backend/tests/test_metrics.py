"""Tests for Prometheus metrics and request/correlation context."""

import os

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def metrics_client(monkeypatch):
    monkeypatch.setenv("METRICS_ENABLED", "true")
    from app.config import Settings

    monkeypatch.setattr("app.config.settings", Settings(metrics_enabled=True))
    monkeypatch.setattr("app.routers.metrics.settings", Settings(metrics_enabled=True))
    return TestClient(app)


def test_metrics_disabled_returns_404(client, monkeypatch):
    monkeypatch.setenv("METRICS_ENABLED", "false")
    from app.config import Settings

    monkeypatch.setattr("app.routers.metrics.settings", Settings(metrics_enabled=False))
    response = client.get("/api/metrics")
    assert response.status_code == 404


def test_metrics_enabled_returns_prometheus_text(metrics_client):
    response = metrics_client.get("/api/metrics")
    assert response.status_code == 200
    assert "text/plain" in response.headers.get("content-type", "")
    body = response.text
    assert "kshetranetra_http_requests_total" in body


def test_request_id_and_correlation_id_headers(client):
    response = client.get(
        "/api/health",
        headers={
            "X-Request-ID": "req-test-123",
            "X-Correlation-ID": "corr-test-456",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("X-Request-ID") == "req-test-123"
    assert response.headers.get("X-Correlation-ID") == "corr-test-456"


def test_correlation_id_defaults_to_request_id(client):
    response = client.get("/api/health", headers={"X-Request-ID": "req-only-789"})
    assert response.status_code == 200
    assert response.headers.get("X-Correlation-ID") == "req-only-789"


def test_record_wargame_turn_increments_counter():
    from app.metrics import WARGAME_TURNS_TOTAL, record_wargame_turn

    before = WARGAME_TURNS_TOTAL.labels(action="decide")._value.get()
    record_wargame_turn("decide")
    after = WARGAME_TURNS_TOTAL.labels(action="decide")._value.get()
    assert after == before + 1