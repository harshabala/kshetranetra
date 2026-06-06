"""Tests for admin recent logs endpoint."""


def test_recent_logs_requires_admin(client, auth_headers):
    resp = client.get("/api/admin/logs/recent", headers=auth_headers)
    assert resp.status_code == 403


def test_recent_logs_admin_success(client, admin_headers):
    resp = client.get("/api/admin/logs/recent", headers=admin_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert "lines" in body
    assert isinstance(body["lines"], list)


def test_recent_logs_returns_list(client, admin_headers):
    resp = client.get("/api/admin/logs/recent", headers=admin_headers)
    assert resp.status_code == 200
    assert isinstance(resp.json()["lines"], list)