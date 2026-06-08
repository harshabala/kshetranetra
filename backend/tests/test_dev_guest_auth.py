from unittest.mock import patch

from app.models.user import User


def test_dev_guest_login_issues_jwt(client):
    resp = client.post("/api/auth/dev-guest")
    assert resp.status_code == 200
    body = resp.json()
    assert body["email"] == "guest@local.dev"
    assert body["role"] == "guest"
    assert body["access_token"]
    assert body["user_id"]


def test_dev_guest_login_reuses_existing_user(client, db):
    first = client.post("/api/auth/dev-guest")
    assert first.status_code == 200
    user_id = first.json()["user_id"]

    second = client.post("/api/auth/dev-guest")
    assert second.status_code == 200
    assert second.json()["user_id"] == user_id

    user = db.query(User).filter(User.email == "guest@local.dev").one()
    assert str(user.id) == user_id
    assert user.role == "guest"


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