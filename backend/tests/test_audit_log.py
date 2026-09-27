"""Tests for the security audit log.

Covers:
- successful login writes auth.login row
- failed login writes auth.login_failed row with email but NO password
- LLM key change writes llm.key_change with no key material in detail
- record_audit never raises even when DB write fails
- admin audit endpoint returns rows and rejects non-admins
"""
from __future__ import annotations

import uuid
from unittest.mock import MagicMock, patch

import pytest

from app.database import SessionLocal
from app.models.audit_log import AuditLog
from app.models.user import User


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _register_and_get_token(client) -> tuple[str, str]:
    email = f"audit-{uuid.uuid4().hex[:8]}@example.com"
    resp = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "TestPass123!",
            "display_name": "Audit User",
            "accept_terms": True,
        },
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return email, token


def _promote_to_admin(email: str) -> None:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).one()
        user.role = "admin"
        db.commit()
    finally:
        db.close()


def _auth_headers(token: str) -> dict:
    return {
        "Authorization": f"Bearer {token}",
        "Cookie": f"kshetra_token={token}",
    }


# ---------------------------------------------------------------------------
# auth.login — successful
# ---------------------------------------------------------------------------

class TestLoginAudit:
    def test_successful_login_writes_auth_login_row(self, client):
        email, _ = _register_and_get_token(client)

        db = SessionLocal()
        try:
            # Clear existing rows so our assertion is clean
            before = db.query(AuditLog).filter(
                AuditLog.action == "auth.login",
                AuditLog.detail.op("->>")("email") == email,  # JSONB op in PG; falls back in SQLite
            ).count()
        except Exception:
            before = 0
        finally:
            db.close()

        resp = client.post(
            "/api/auth/login",
            json={"email": email, "password": "TestPass123!"},
        )
        assert resp.status_code == 200, resp.text

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "auth.login")
                .order_by(AuditLog.created_at.desc())
                .limit(20)
                .all()
            )
            matching = [r for r in rows if (r.detail or {}).get("email") == email]
            assert len(matching) >= 1, f"Expected auth.login row for {email!r}, got {rows}"
            row = matching[0]
            # Must never contain password or token
            detail_str = str(row.detail)
            assert "TestPass123" not in detail_str
            assert "password" not in detail_str.lower()
        finally:
            db.close()

    def test_failed_login_writes_auth_login_failed_row(self, client):
        email, _ = _register_and_get_token(client)
        wrong_password = "WRONG_PASSWORD_xyzzy"

        resp = client.post(
            "/api/auth/login",
            json={"email": email, "password": wrong_password},
        )
        assert resp.status_code == 401, resp.text

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "auth.login_failed")
                .order_by(AuditLog.created_at.desc())
                .limit(20)
                .all()
            )
            matching = [r for r in rows if (r.detail or {}).get("email") == email]
            assert len(matching) >= 1, f"Expected auth.login_failed row for {email!r}"
            row = matching[0]
            detail_str = str(row.detail)
            # email is safe to log; password must NOT appear
            assert email in detail_str
            assert wrong_password not in detail_str
            assert "WRONG_PASSWORD" not in detail_str
        finally:
            db.close()

    def test_failed_login_detail_has_email_key(self, client):
        email, _ = _register_and_get_token(client)
        client.post("/api/auth/login", json={"email": email, "password": "badpass"})

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "auth.login_failed")
                .order_by(AuditLog.created_at.desc())
                .limit(20)
                .all()
            )
            matching = [r for r in rows if (r.detail or {}).get("email") == email]
            assert matching, "No auth.login_failed row found"
            assert matching[0].detail is not None
            assert "email" in matching[0].detail
        finally:
            db.close()


# ---------------------------------------------------------------------------
# auth.register
# ---------------------------------------------------------------------------

class TestRegisterAudit:
    def test_register_writes_auth_register_row(self, client):
        email = f"reg-audit-{uuid.uuid4().hex[:8]}@example.com"
        resp = client.post(
            "/api/auth/register",
            json={
                "email": email,
                "password": "RegPass123!",
                "display_name": "Reg User",
                "accept_terms": True,
            },
        )
        assert resp.status_code == 200, resp.text

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "auth.register")
                .order_by(AuditLog.created_at.desc())
                .limit(20)
                .all()
            )
            matching = [r for r in rows if (r.detail or {}).get("email") == email]
            assert len(matching) >= 1, "Expected auth.register row"
            row = matching[0]
            # Must not contain password
            assert "RegPass123" not in str(row.detail)
        finally:
            db.close()


# ---------------------------------------------------------------------------
# llm.key_change — no key material
# ---------------------------------------------------------------------------

class TestLLMKeyChangeAudit:
    def test_llm_key_change_writes_row_without_key_material(self, client):
        email, token = _register_and_get_token(client)
        _promote_to_admin(email)
        headers = _auth_headers(token)

        secret_key = "sk-super-secret-anthropic-key-12345"

        with (
            patch("app.routers.settings.update_runtime_config"),
            patch("app.routers.settings.invalidate_generation_cache"),
            patch("app.routers.settings.invalidate_catalog_cache"),
            patch("app.routers.settings._build_status", return_value={"ok": True}),
        ):
            resp = client.put(
                "/api/settings/llm",
                json={
                    "provider": "anthropic",
                    "model": "claude-3-5-sonnet-20241022",
                    "api_key_primary": secret_key,
                },
                headers=headers,
            )
            # 200 or whatever the patched handler returns
            assert resp.status_code == 200, resp.text

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "llm.key_change")
                .order_by(AuditLog.created_at.desc())
                .limit(10)
                .all()
            )
            assert len(rows) >= 1, "Expected llm.key_change audit row"
            row = rows[0]
            detail_str = str(row.detail)
            # Key must NOT be stored
            assert secret_key not in detail_str
            assert "sk-super-secret" not in detail_str
            # Provider and model metadata is safe to log
            assert "anthropic" in detail_str
        finally:
            db.close()


# ---------------------------------------------------------------------------
# record_audit — never raises
# ---------------------------------------------------------------------------

class TestRecordAuditNeverRaises:
    def test_record_audit_swallows_db_error(self):
        """record_audit must not propagate exceptions — auditing can't break primary flows."""
        from app.services.audit import record_audit

        broken_session = MagicMock()
        broken_session.add.side_effect = RuntimeError("DB is on fire")

        # Should complete without raising
        record_audit(broken_session, action="auth.login", user_id=None)

    def test_record_audit_with_commit_error(self):
        from app.services.audit import record_audit

        broken_session = MagicMock()
        broken_session.commit.side_effect = Exception("commit failed")

        record_audit(broken_session, action="auth.login", user_id=None)

    def test_record_audit_with_none_session(self):
        """Passing None as db should also be handled gracefully."""
        from app.services.audit import record_audit

        # Should not raise
        record_audit(None, action="auth.login", user_id=None)


# ---------------------------------------------------------------------------
# account.delete — audit trail survives deletion (user_id SET NULL via FK)
# ---------------------------------------------------------------------------

class TestAccountDeletionAudit:
    def test_account_delete_audit_row_survives_user_deletion(self, client):
        email = f"del-audit-{uuid.uuid4().hex[:8]}@example.com"
        password = "DelPass123!"
        resp = client.post(
            "/api/auth/register",
            json={
                "email": email,
                "password": password,
                "display_name": "Delete Me",
                "accept_terms": True,
            },
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()
        token = data["access_token"]
        user_id = data["user_id"]
        headers = _auth_headers(token)

        del_resp = client.request(
            "DELETE",
            "/api/auth/account",
            json={"password": password},
            headers=headers,
        )
        assert del_resp.status_code == 200, del_resp.text

        db = SessionLocal()
        try:
            rows = (
                db.query(AuditLog)
                .filter(AuditLog.action == "account.delete")
                .order_by(AuditLog.created_at.desc())
                .limit(20)
                .all()
            )
            matching = [r for r in rows if (r.detail or {}).get("email") == email]
            assert matching, "Expected account.delete audit row to survive user deletion"
            row = matching[0]
            # FK ON DELETE SET NULL — row persists but user link is cleared.
            assert row.user_id is None
            assert password not in str(row.detail)
        finally:
            db.close()


# ---------------------------------------------------------------------------
# Admin audit endpoint
# ---------------------------------------------------------------------------

class TestAdminAuditEndpoint:
    def _make_admin(self, client):
        from app.database import SessionLocal as _SL
        from app.models.user import User

        email = f"admin-audit-{uuid.uuid4().hex[:8]}@example.com"
        resp = client.post(
            "/api/auth/register",
            json={
                "email": email,
                "password": "AdminPass123!",
                "display_name": "Admin",
                "accept_terms": True,
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        token = data["access_token"]
        user_id = data["user_id"]

        db = _SL()
        try:
            u = db.get(User, uuid.UUID(user_id))
            u.role = "admin"
            db.commit()
        finally:
            db.close()
        return _auth_headers(token)

    def test_admin_can_fetch_audit_log(self, client):
        admin_h = self._make_admin(client)
        resp = client.get("/api/admin/audit", headers=admin_h)
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert "items" in body
        assert isinstance(body["items"], list)

    def test_non_admin_rejected(self, client):
        _, token = _register_and_get_token(client)
        headers = _auth_headers(token)
        resp = client.get("/api/admin/audit", headers=headers)
        assert resp.status_code == 403

    def test_unauthenticated_rejected(self, client):
        resp = client.get("/api/admin/audit")
        assert resp.status_code == 401

    def test_audit_endpoint_returns_recent_entries(self, client):
        admin_h = self._make_admin(client)

        # Trigger a login to seed an audit row
        email, _ = _register_and_get_token(client)
        client.post("/api/auth/login", json={"email": email, "password": "TestPass123!"})

        resp = client.get("/api/admin/audit", headers=admin_h)
        assert resp.status_code == 200
        body = resp.json()
        # At least one auth.login or auth.register row should exist
        actions = [item["action"] for item in body["items"]]
        assert any(a.startswith("auth.") for a in actions)

    def test_audit_endpoint_pagination(self, client):
        admin_h = self._make_admin(client)
        resp = client.get("/api/admin/audit?limit=5", headers=admin_h)
        assert resp.status_code == 200
        body = resp.json()
        assert len(body["items"]) <= 5

    def test_audit_rows_have_expected_fields(self, client):
        admin_h = self._make_admin(client)
        resp = client.get("/api/admin/audit?limit=1", headers=admin_h)
        assert resp.status_code == 200
        body = resp.json()
        if body["items"]:
            row = body["items"][0]
            assert "id" in row
            assert "action" in row
            assert "created_at" in row
