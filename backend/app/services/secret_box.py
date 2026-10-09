"""Symmetric encryption for secrets stored in the database.

Uses Fernet (AES-128-CBC + HMAC-SHA256) with the key from
SETTINGS_ENCRYPTION_KEY. Generate one with:

    python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
"""

from __future__ import annotations

import json
import os

from cryptography.fernet import Fernet, InvalidToken

ENV_VAR = "SETTINGS_ENCRYPTION_KEY"


class SecretBoxUnavailable(RuntimeError):
    """No (valid) encryption key is configured."""


def validate_key(key: str) -> None:
    """Raise ValueError when ``key`` is not a usable Fernet key."""
    try:
        Fernet(key.encode("ascii"))
    except Exception as exc:  # binascii/ValueError for malformed keys
        raise ValueError(
            f"{ENV_VAR} must be a urlsafe-base64 32-byte Fernet key "
            "(generate with cryptography.fernet.Fernet.generate_key())"
        ) from exc


def _fernet() -> Fernet:
    key = (os.getenv(ENV_VAR) or "").strip()
    if not key:
        raise SecretBoxUnavailable(f"{ENV_VAR} is not set")
    try:
        return Fernet(key.encode("ascii"))
    except Exception as exc:
        raise SecretBoxUnavailable(f"{ENV_VAR} is not a valid Fernet key") from exc


def is_available() -> bool:
    try:
        _fernet()
        return True
    except SecretBoxUnavailable:
        return False


def encrypt_json(data: dict) -> str:
    return _fernet().encrypt(json.dumps(data, sort_keys=True).encode("utf-8")).decode("ascii")


def decrypt_json(token: str) -> dict:
    try:
        raw = _fernet().decrypt(token.encode("ascii"))
    except InvalidToken as exc:
        raise SecretBoxUnavailable(
            f"stored secrets cannot be decrypted with the current {ENV_VAR}"
        ) from exc
    data = json.loads(raw.decode("utf-8"))
    return data if isinstance(data, dict) else {}
