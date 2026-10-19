"""Account lifecycle: email verify, password reset, login lockout, transactional email."""
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt

from app.models.user import User
from app.routers import auth as auth_router
from app.services.auth_service import AuthService
from app.services import email as email_service


def _register_user(client, email: str | None = None, password: str = "testpassword123"):
    email = email or f"lifecycle-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": password,
            "display_name": "Lifecycle User",
            "accept_terms": True,
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    return email, password, data


def test_action_token_create_and_decode():
    user_id = str(uuid.uuid4())
    token = AuthService.create_action_token(user_id, "user@example.com", "email_verify")
    payload = AuthService.decode_action_token(token, "email_verify")
    assert payload is not None
    assert payload["sub"] == user_id
    assert payload["email"] == "user@example.com"
    assert payload["purpose"] == "email_verify"

    wrong_purpose = AuthService.decode_action_token(token, "password_reset")
    assert wrong_purpose is None


def test_action_token_rejects_expired():
    user_id = str(uuid.uuid4())
    with patch.object(
        AuthService,
        "create_action_token",
        wraps=AuthService.create_action_token,
    ):
        token = jwt.encode(
            {
                "sub": user_id,
                "email": "user@example.com",
                "purpose": "email_verify",
                "exp": datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(hours=1),
            },
            AuthService.SECRET_KEY,
            algorithm=AuthService.ALGORITHM,
        )
    assert AuthService.decode_action_token(token, "email_verify") is None


def test_access_token_rejects_action_purpose_token():
    user_id = str(uuid.uuid4())
    token = AuthService.create_action_token(user_id, "user@example.com", "password_reset")
    assert AuthService.decode_access_token(token) is None


def test_send_email_noop_when_smtp_unconfigured(caplog):
    with patch.dict("os.environ", {}, clear=False):
        for key in ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"):
            email_service.os.environ.pop(key, None)
        result = email_service.send_email(
            "user@example.com",
            "Test",
            "<p>Hi</p>",
            "Hi",
        )
    assert result is False
    assert "SMTP not configured" in caplog.text


def test_verify_email_marks_user_verified(client_db, db):
    email, _, data = _register_user(client_db)
    user = db.query(User).filter(User.email == email).one()
    assert user.email_verified_at is None

    token = AuthService.create_action_token(str(user.id), user.email, "email_verify")
    response = client_db.post("/api/auth/verify-email", json={"token": token})
    assert response.status_code == 200, response.text
    db.refresh(user)
    assert user.email_verified_at is not None

    me = client_db.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {data['access_token']}",
            "Cookie": f"kshetra_token={data['access_token']}",
        },
    )
    assert me.status_code == 200
    assert me.json()["email_verified"] is True


def test_resend_verification_requires_auth(client):
    response = client.post("/api/auth/resend-verification")
    assert response.status_code == 401


def test_resend_verification_sends_for_authenticated_user(client_db, db):
    email, _, data = _register_user(client_db)
    headers = {
        "Authorization": f"Bearer {data['access_token']}",
        "Cookie": f"kshetra_token={data['access_token']}",
    }

    with patch("app.routers.auth.send_verification_email") as mock_send:
        response = client_db.post("/api/auth/resend-verification", headers=headers)
    assert response.status_code == 200
    mock_send.assert_called_once()


def test_forgot_password_always_returns_generic_message(client_db, db):
    email, _, _ = _register_user(client_db)

    with patch("app.routers.auth.send_password_reset_email") as mock_send:
        known = client_db.post("/api/auth/forgot-password", json={"email": email})
        unknown = client_db.post(
            "/api/auth/forgot-password",
            json={"email": "nobody@example.com"},
        )

    assert known.status_code == 200
    assert unknown.status_code == 200
    assert known.json()["message"] == unknown.json()["message"]
    mock_send.assert_called_once()


def test_reset_password_updates_hash_and_clears_lockout(client_db, db):
    email, old_password, _ = _register_user(client_db)
    user = db.query(User).filter(User.email == email).one()
    user.failed_login_count = 5
    user.locked_until = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=15)
    db.commit()

    token = AuthService.create_action_token(str(user.id), user.email, "password_reset")
    response = client_db.post(
        "/api/auth/reset-password",
        json={"token": token, "new_password": "newpassword999"},
    )
    assert response.status_code == 200, response.text

    db.refresh(user)
    assert user.failed_login_count == 0
    assert user.locked_until is None
    assert AuthService.verify_password("newpassword999", user.hashed_password)
    assert not AuthService.verify_password(old_password, user.hashed_password)


def test_change_email_flow(client_db, db):
    email, _, data = _register_user(client_db)
    headers = {
        "Authorization": f"Bearer {data['access_token']}",
        "Cookie": f"kshetra_token={data['access_token']}",
    }
    new_email = f"new-{uuid.uuid4().hex[:8]}@example.com"

    with patch("app.routers.auth.send_change_email_verification") as mock_send:
        response = client_db.post(
            "/api/auth/change-email",
            headers=headers,
            json={"new_email": new_email},
        )
    assert response.status_code == 200, response.text
    mock_send.assert_called_once()

    user = db.query(User).filter(User.email == email).one()
    assert user.pending_email == new_email

    token = AuthService.create_action_token(
        str(user.id),
        new_email,
        "change_email",
        extra_claims={"new_email": new_email},
    )
    verify = client_db.post("/api/auth/verify-email", json={"token": token})
    assert verify.status_code == 200, verify.text

    db.refresh(user)
    assert user.email == new_email
    assert user.pending_email is None
    assert user.email_verified_at is not None


def test_login_lockout_after_failed_attempts(client_db, db, monkeypatch):
    monkeypatch.setattr(auth_router, "LOGIN_LOCKOUT_MAX_ATTEMPTS", 3)
    monkeypatch.setattr(auth_router, "LOGIN_LOCKOUT_MINUTES", 15)

    email, password, _ = _register_user(client_db)

    for _ in range(3):
        bad = client_db.post(
            "/api/auth/login",
            json={"email": email, "password": "wrong-password"},
        )
        assert bad.status_code == 401

    locked = client_db.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert locked.status_code == 429
    assert "locked" in locked.json()["detail"].lower()

    user = db.query(User).filter(User.email == email).one()
    assert user.failed_login_count >= 3
    assert user.locked_until is not None


def test_register_includes_email_verified_flag(client):
    _, _, data = _register_user(client)
    assert data["email_verified"] is False

def test_password_change_revokes_previously_issued_tokens(client):
    from tests.conftest import _register_test_user, auth_headers_for_token

    user = _register_test_user(client)
    old_headers = {"Authorization": user["headers"]["Authorization"]}
    client.cookies.clear()

    changed = client.post(
        "/api/auth/change-password",
        json={"current_password": "testpassword123", "new_password": "a-new-password-456"},
        headers=old_headers,
    )
    assert changed.status_code == 200, changed.text
    new_token = changed.json()["access_token"]
    client.cookies.clear()

    assert client.get("/api/auth/me", headers=old_headers).status_code == 401
    assert client.get("/api/auth/me", headers=auth_headers_for_token(new_token)).status_code == 200


def test_logout_revokes_the_bearer_token_too(client):
    from tests.conftest import _register_test_user

    user = _register_test_user(client)
    headers = {"Authorization": user["headers"]["Authorization"]}
    client.cookies.clear()
    assert client.get("/api/auth/me", headers=headers).status_code == 200

    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_revoked_token_cannot_open_a_websocket(client):
    from tests.conftest import _register_test_user

    from tests.conftest import ws_ticket_for

    user = _register_test_user(client)
    headers = {"Authorization": user["headers"]["Authorization"]}
    client.cookies.clear()
    ticket = ws_ticket_for(client, user)  # issued before logout
    client.post("/api/auth/logout", headers=headers)

    with client.websocket_connect(f"/ws/simulation/{uuid.uuid4()}?ticket={ticket}") as ws:
        message = ws.receive_json()
    assert message["message"] == "User not found or inactive"
