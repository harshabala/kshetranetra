"""Least-privilege deploy smoke account: role limits, CLI, spend isolation."""

import io
import uuid
from unittest.mock import patch

import pytest

from app.cli import CliError, _read_password, create_smoke_user, main
from app.database import SessionLocal
from app.models.user import User
from tests.conftest import auth_headers_for_token

SMOKE_PASSWORD = "a-long-random-smoke-password-123"


def _smoke_user(client, email=None) -> dict:
    email = email or f"smoke-{uuid.uuid4().hex[:8]}@example.com"
    user_id, created = create_smoke_user(email, SMOKE_PASSWORD)
    assert created
    client.cookies.clear()
    login = client.post("/api/auth/login", json={"email": email, "password": SMOKE_PASSWORD})
    assert login.status_code == 200, login.text
    client.cookies.clear()
    return {
        "email": email,
        "user_id": uuid.UUID(user_id),
        "headers": {"Authorization": f"Bearer {login.json()['access_token']}"},
    }


def test_smoke_role_can_only_reach_smoke_endpoints(client):
    smoke = _smoke_user(client)
    headers = smoke["headers"]

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200 and me.json()["role"] == "smoke"

    for method, path in (
        ("get", "/api/wargame/sessions"),
        ("get", "/api/scenarios"),
        ("post", "/api/wargame/start"),
        ("post", "/api/auth/ws-ticket"),
        ("put", "/api/settings/llm"),
        ("get", "/api/admin/audit"),
        ("get", "/api/templates"),
    ):
        kwargs = {} if method == "get" else {"json": {}}
        resp = getattr(client, method)(path, headers=headers, **kwargs)
        assert resp.status_code == 403, (method, path, resp.status_code)


def test_smoke_recap_dispatch_is_restricted_to_smoke_role(client, auth_headers, monkeypatch):
    monkeypatch.setattr("app.routers.wargame.app_settings.deploy_smoke_enabled", True)
    denied = client.post("/api/wargame/smoke/recap-dispatch", headers=auth_headers)
    assert denied.status_code == 403


def test_smoke_recap_flow_uses_mock_video_and_no_llm(client, monkeypatch, tmp_path):
    from app.services import video_gen

    monkeypatch.setattr("app.routers.wargame.app_settings.deploy_smoke_enabled", True)
    monkeypatch.setattr(video_gen, "GENERATED_ROOT", tmp_path)
    monkeypatch.setattr("app.config.settings.video_provider", "veo")  # paid provider configured
    smoke = _smoke_user(client)

    with (
        patch("app.services.video_gen.create_video_adapter") as paid_adapter,
        patch("app.services.wargame_llm_client.create_llm_adapter") as llm,
    ):
        first = client.post("/api/wargame/smoke/recap-dispatch", headers=smoke["headers"])
        assert first.status_code == 200, first.text
        session_id = first.json()["session_id"]
        status = client.get(f"/api/wargame/{session_id}/recap/status", headers=smoke["headers"])

    assert status.status_code == 200
    assert status.json()["status"] == "ready", status.json()
    assert status.json()["provider"] == "mock"
    paid_adapter.assert_not_called()
    llm.assert_not_called()

    # Idempotent: the same fixture session is reused on the next deploy.
    second = client.post("/api/wargame/smoke/recap-dispatch", headers=smoke["headers"])
    assert second.status_code == 200
    assert second.json()["session_id"] == session_id


def test_smoke_usage_is_outside_the_global_budget(client, monkeypatch):
    from app.services.usage_limits import UsageKind, UsageLimitExceeded, consume

    smoke = _smoke_user(client)
    monkeypatch.setattr("app.config.settings.global_daily_video_gens_cap", 1)
    db = SessionLocal()
    try:
        # A real user uses the whole global budget...
        real = User(email=f"real-{uuid.uuid4().hex[:6]}@example.com", hashed_password="x", role="user")
        db.add(real)
        db.commit()
        consume(db, real.id, UsageKind.VIDEO_GEN)
        db.commit()
        # ...yet the smoke account still runs, bounded by its own daily cap.
        consume(db, smoke["user_id"], UsageKind.VIDEO_GEN)
        db.commit()
        monkeypatch.setattr("app.config.settings.video_max_per_user_per_day", 1)
        with pytest.raises(UsageLimitExceeded):
            consume(db, smoke["user_id"], UsageKind.VIDEO_GEN)
    finally:
        db.rollback()
        db.close()


def test_cli_creates_and_rotates_smoke_user(client):
    email = f"smoke-{uuid.uuid4().hex[:8]}@example.com"
    user_id, created = create_smoke_user(email, SMOKE_PASSWORD)
    assert created
    client.cookies.clear()
    old = client.post("/api/auth/login", json={"email": email, "password": SMOKE_PASSWORD})
    old_token = old.json()["access_token"]

    new_password = "a-different-rotated-password-456"
    same_id, created_again = create_smoke_user(email, new_password)
    assert same_id == user_id and not created_again

    client.cookies.clear()
    assert client.post("/api/auth/login", json={"email": email, "password": SMOKE_PASSWORD}).status_code == 401
    assert client.post("/api/auth/login", json={"email": email, "password": new_password}).status_code == 200
    client.cookies.clear()
    # Rotation revokes tokens minted with the old password.
    assert client.get("/api/auth/me", headers=auth_headers_for_token(old_token)).status_code == 401

    db = SessionLocal()
    try:
        user = db.get(User, uuid.UUID(user_id))
        assert user.role == "smoke" and user.is_active
    finally:
        db.close()


def test_cli_refuses_to_repurpose_a_real_account(auth_user):
    db = SessionLocal()
    try:
        email = db.get(User, auth_user["user_id"]).email
    finally:
        db.close()
    with pytest.raises(CliError, match="already exists"):
        create_smoke_user(email, SMOKE_PASSWORD)


def test_cli_reads_password_from_env_or_stdin_never_argv(monkeypatch):
    monkeypatch.setenv("SMOKE_USER_PASSWORD", SMOKE_PASSWORD)
    assert _read_password() == SMOKE_PASSWORD

    monkeypatch.delenv("SMOKE_USER_PASSWORD")
    assert _read_password(io.StringIO(SMOKE_PASSWORD + "\n")) == SMOKE_PASSWORD

    with pytest.raises(CliError, match="at least"):
        _read_password(io.StringIO("short\n"))

    # There is no --password flag.
    with pytest.raises(SystemExit):
        main(["create-smoke-user", "--email", "x@example.com", "--password", "nope"])


def test_cli_main_end_to_end(monkeypatch, capsys):
    email = f"smoke-{uuid.uuid4().hex[:8]}@example.com"
    monkeypatch.setenv("SMOKE_USER_PASSWORD", SMOKE_PASSWORD)
    assert main(["create-smoke-user", "--email", email]) == 0
    out = capsys.readouterr().out
    assert "created smoke account" in out
    assert SMOKE_PASSWORD not in out
    assert main(["create-smoke-user", "--email", email]) == 0
    assert "rotated password" in capsys.readouterr().out

