"""Zero-downtime JWT secret rotation via JWT_SECRET_PREVIOUS (verify-only)."""

import time
import uuid
from datetime import timedelta

import jwt
import pytest

from app.services.auth_service import AuthService

OLD_SECRET = "retired-signing-secret-" + "o" * 40
OTHER_SECRET = "unrelated-signing-secret-" + "z" * 40


def _sign(secret: str, **extra) -> str:
    claims = {
        "sub": str(uuid.uuid4()),
        "email": "user@example.com",
        "exp": int(time.time()) + 3600,
        "tv": 0,
        **extra,
    }
    return jwt.encode(claims, secret, algorithm=AuthService.ALGORITHM)


@pytest.fixture
def rotating(monkeypatch):
    monkeypatch.setattr(AuthService, "PREVIOUS_SECRET_KEYS", (OLD_SECRET,))


def test_token_signed_with_previous_secret_is_accepted_during_rotation(rotating):
    assert AuthService.decode_access_token(_sign(OLD_SECRET)) is not None


def test_previous_secret_is_rejected_once_removed():
    assert AuthService.PREVIOUS_SECRET_KEYS == ()
    assert AuthService.decode_access_token(_sign(OLD_SECRET)) is None


def test_unknown_secret_is_rejected_even_while_rotating(rotating):
    assert AuthService.decode_access_token(_sign(OTHER_SECRET)) is None


def test_new_tokens_are_signed_with_the_current_secret_only(rotating):
    token = AuthService.create_access_token("user-1", "a@example.com")
    jwt.decode(token, AuthService.SECRET_KEY, algorithms=[AuthService.ALGORITHM])
    with pytest.raises(jwt.InvalidSignatureError):
        jwt.decode(token, OLD_SECRET, algorithms=[AuthService.ALGORITHM])


def test_expired_token_is_rejected_even_with_valid_previous_signature(rotating):
    assert AuthService.decode_access_token(_sign(OLD_SECRET, exp=int(time.time()) - 5)) is None


def test_action_tokens_follow_the_same_rotation_rule(rotating):
    token = jwt.encode(
        {
            "sub": "u1",
            "email": "a@example.com",
            "purpose": "password_reset",
            "exp": int(time.time()) + 600,
        },
        OLD_SECRET,
        algorithm=AuthService.ALGORITHM,
    )
    assert AuthService.decode_action_token(token, "password_reset") is not None
    assert AuthService.decode_action_token(token, "email_verify") is None


def test_previous_secrets_parse_from_comma_separated_env(monkeypatch):
    from app.services.auth_service import _get_previous_jwt_secrets

    monkeypatch.setenv("JWT_SECRET_PREVIOUS", f" {OLD_SECRET} , ,{OTHER_SECRET}")
    assert _get_previous_jwt_secrets() == (OLD_SECRET, OTHER_SECRET)
    monkeypatch.delenv("JWT_SECRET_PREVIOUS")
    assert _get_previous_jwt_secrets() == ()
