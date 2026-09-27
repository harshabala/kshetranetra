from unittest.mock import patch

from app.models.user import User


def test_dev_guest_login_issues_jwt(client):
    resp = client.post("/api/auth/dev-guest")
    assert resp.status_code == 200
    body = resp.json()
    assert body["email"].startswith("guest-")
    assert body["email"].endswith("@local.dev")
    assert body["role"] == "guest"
    assert body["access_token"]
    assert body["user_id"]


def test_dev_guests_get_isolated_identities(client, db):
    first = client.post("/api/auth/dev-guest")
    second = client.post("/api/auth/dev-guest")
    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["user_id"] != second.json()["user_id"]

    user = db.query(User).filter(User.email == first.json()["email"]).one()
    assert user.role == "guest"


def test_dev_guest_cannot_read_another_guests_war(client):
    from tests.conftest import auth_headers_for_token

    owner = client.post("/api/auth/dev-guest").json()
    intruder = client.post("/api/auth/dev-guest").json()
    created = client.post(
        "/api/scenarios",
        headers=auth_headers_for_token(owner["access_token"]),
        json={"prompt": "India-China border escalation in Ladakh"},
    )
    assert created.status_code == 200
    scenario_id = created.json()["id"]

    client.cookies.clear()
    denied = client.get(
        f"/api/scenarios/{scenario_id}",
        headers=auth_headers_for_token(intruder["access_token"]),
    )
    assert denied.status_code == 403
    listed = client.get(
        "/api/scenarios",
        headers=auth_headers_for_token(intruder["access_token"]),
    )
    assert listed.status_code == 200
    assert all(item["id"] != scenario_id for item in listed.json())


def test_guest_accounts_refuse_password_login(client):
    guest = client.post("/api/auth/dev-guest").json()
    client.cookies.clear()
    for password in ("guest-dev-local", "", "testpassword123"):
        resp = client.post(
            "/api/auth/login",
            json={"email": guest["email"], "password": password or "x"},
        )
        assert resp.status_code in {401, 422}


def test_dev_guest_mode_is_never_enabled_in_production(monkeypatch):
    from app import config

    monkeypatch.setenv("DEV_GUEST_MODE", "true")
    monkeypatch.setattr(config.settings, "environment", "production")
    assert config.is_dev_guest_mode_enabled() is False


def test_dev_guest_can_create_scenario(client):
    guest = client.post("/api/auth/dev-guest")
    token = guest.json()["access_token"]

    resp = client.post(
        "/api/scenarios",
        headers={"Authorization": f"Bearer {token}"},
        json={"prompt": "India-China border escalation in Ladakh"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["prompt_text"].startswith("India-China")
    assert body["status"] == "enriching"


@patch("app.routers.auth.is_dev_guest_mode_enabled", return_value=False)
def test_dev_guest_disabled_outside_development(mock_flag, client):
    resp = client.post("/api/auth/dev-guest")
    assert resp.status_code == 403