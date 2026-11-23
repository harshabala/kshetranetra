"""Tests for direct bcrypt password hashing and legacy hash compatibility (SEC-KN-deps)."""

from __future__ import annotations

from datetime import datetime, timezone
import uuid
from fastapi.testclient import TestClient

from app.models.user import User
from app.services.auth_service import AuthService


def test_auth_service_uses_direct_bcrypt():
    """Verify auth_service does not rely on passlib and directly uses bcrypt."""
    import app.services.auth_service as auth_mod
    assert not hasattr(auth_mod, "CryptContext"), "auth_service must not import passlib.context.CryptContext"

    # Test hashing and verifying directly
    password = "TestPassword456!"
    hashed = AuthService.hash_password(password)
    assert hashed.startswith(("$2b$", "$2a$", "$2y$"))
    assert AuthService.verify_password(password, hashed) is True
    assert AuthService.verify_password("WrongPassword", hashed) is False
    assert AuthService.hash_identifies(hashed) is True


def test_old_hash_still_logs_in(client_db: TestClient, db):
    """Verify that an existing pre-computed bcrypt hash still verifies and logs in."""
    email = f"legacy_{uuid.uuid4().hex[:8]}@example.com"
    # Pre-computed bcrypt hash for 'LegacyPass123!'
    legacy_hash = "$2b$12$ZOWa6i2VuPTn/.xFdZiGZuyfhi8bxlfMGFEcDpra.4wjcSuostGze"

    user = User(
        email=email,
        hashed_password=legacy_hash,
        display_name="Legacy Commander",
        role="analyst",
        is_active=True,
        email_verified_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()

    # Login with valid legacy credentials
    res = client_db.post("/api/auth/login", json={"email": email, "password": "LegacyPass123!"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert "access_token" in data

    # Login with invalid credentials must still fail
    bad_res = client_db.post("/api/auth/login", json={"email": email, "password": "WrongPassword!"})
    assert bad_res.status_code == 401
