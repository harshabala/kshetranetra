"""Tests for public client-logs endpoint."""


def test_client_log_valid_payload(client):
    """Valid log payload returns 204 with no body."""
    resp = client.post(
        "/api/client-logs",
        json={
            "level": "error",
            "module": "LiveSimulationWorkspace",
            "message": "WS connection failed",
            "data": {"run_id": "abc-123"},
        },
    )
    assert resp.status_code == 204


def test_client_log_malformed_body(client):
    """Malformed body still returns 204 — logger must never error."""
    resp = client.post(
        "/api/client-logs",
        content=b"not json",
        headers={"Content-Type": "application/json"},
    )
    assert resp.status_code == 204


def test_client_log_empty_body(client):
    """Empty body returns 204."""
    resp = client.post("/api/client-logs", json={})
    assert resp.status_code == 204


def test_client_log_no_auth_required(client):
    """Endpoint is public — no Authorization header needed."""
    resp = client.post(
        "/api/client-logs",
        json={"level": "info", "module": "test", "message": "hi"},
    )
    assert resp.status_code == 204