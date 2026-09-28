"""PyJWT migration: algorithm pinning and compatibility with python-jose tokens."""

import base64
import hashlib
import hmac
import json
import time
import uuid

import jwt

from app.services.auth_service import AuthService


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _hand_signed(header: dict, payload: dict, *, key: str, digest=hashlib.sha256) -> str:
    """Build a compact JWS exactly the way python-jose serialised it."""
    signing_input = (
        _b64(json.dumps(header, separators=(",", ":"), sort_keys=True).encode())
        + "."
        + _b64(json.dumps(payload, separators=(",", ":")).encode())
    )
    signature = hmac.new(key.encode(), signing_input.encode(), digest).digest()
    return f"{signing_input}.{_b64(signature)}"


def _claims(**extra) -> dict:
    return {
        "sub": str(uuid.uuid4()),
        "email": "user@example.com",
        "exp": int(time.time()) + 3600,
        **extra,
    }


def test_token_minted_by_python_jose_still_decodes():
    # python-jose emitted {"alg": "HS256", "typ": "JWT"} with sorted keys and
    # compact separators; tokens issued before the migration must stay valid.
    claims = _claims(tv=0)
    token = _hand_signed({"alg": "HS256", "typ": "JWT"}, claims, key=AuthService.SECRET_KEY)
    payload = AuthService.decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == claims["sub"] and payload["tv"] == 0


def test_new_tokens_keep_the_same_claims():
    token = AuthService.create_access_token("user-1", "a@example.com", token_version=3)
    header = jwt.get_unverified_header(token)
    assert header["alg"] == AuthService.ALGORITHM
    payload = AuthService.decode_access_token(token)
    assert payload["sub"] == "user-1"
    assert payload["email"] == "a@example.com"
    assert payload["tv"] == 3
    assert isinstance(payload["exp"], int) and isinstance(payload["iat"], int)


def test_alg_none_is_rejected():
    unsigned = (
        _b64(json.dumps({"alg": "none", "typ": "JWT"}).encode())
        + "."
        + _b64(json.dumps(_claims()).encode())
        + "."
    )
    assert AuthService.decode_access_token(unsigned) is None


def test_algorithm_confusion_is_rejected():
    # Same secret, different HMAC size than configured: must not be accepted.
    other = "HS512" if AuthService.ALGORITHM != "HS512" else "HS256"
    token = jwt.encode(_claims(), AuthService.SECRET_KEY, algorithm=other)
    assert AuthService.decode_access_token(token) is None
    # An asymmetric header signed with the shared secret as an "HMAC key".
    forged = _hand_signed({"alg": "RS256", "typ": "JWT"}, _claims(), key=AuthService.SECRET_KEY)
    assert AuthService.decode_access_token(forged) is None


def test_expired_tampered_and_expless_tokens_map_to_none():
    expired = jwt.encode(
        _claims(exp=int(time.time()) - 5), AuthService.SECRET_KEY, algorithm=AuthService.ALGORITHM
    )
    assert AuthService.decode_access_token(expired) is None

    good = AuthService.create_access_token("user-1", "a@example.com")
    tampered = good[:-2] + ("AA" if not good.endswith("AA") else "BB")
    assert AuthService.decode_access_token(tampered) is None

    no_exp = jwt.encode(
        {"sub": "user-1", "email": "a@example.com"},
        AuthService.SECRET_KEY,
        algorithm=AuthService.ALGORITHM,
    )
    assert AuthService.decode_access_token(no_exp) is None
    assert AuthService.decode_access_token("not-a-jwt") is None


def test_rejected_tokens_return_401(client):
    forged = _hand_signed({"alg": "HS512", "typ": "JWT"}, _claims(), key=AuthService.SECRET_KEY,
                          digest=hashlib.sha512)
    client.cookies.clear()
    resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})
    assert resp.status_code == 401


def test_unsupported_jwt_algorithm_env_is_refused(monkeypatch):
    import pytest

    from app.services import auth_service

    monkeypatch.setenv("JWT_ALGORITHM", "none")
    with pytest.raises(RuntimeError, match="JWT_ALGORITHM"):
        auth_service._get_jwt_algorithm()
