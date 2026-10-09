"""Settings encryption (Fernet) across cryptography upgrades."""

import pytest

from app.services import secret_box

KEY = "L0fz0n7xGxN2c0pZ7YzH1q3m4Yl1bqVvX0j8H9yq3Zk="
# Encrypted with cryptography 49.0.0 (before the 50.x upgrade) under KEY.
TOKEN_FROM_CRYPTOGRAPHY_49 = (
    "gAAAAABquq7wurNXGWxx6fQKkaUMzuZAuIu6Ql-LbjmCxLV0SXJUdN0djrpZKya7lCq4uvelptZOzTfkm"
    "kpdI6qZavBeFPBdMgqhStE9rG_f8__BIZLE-HrypDftUmGdRmSvjqnX1buR"
)


@pytest.fixture(autouse=True)
def _key(monkeypatch):
    monkeypatch.setenv(secret_box.ENV_VAR, KEY)


def test_round_trip():
    data = {"api_key_primary": "sk-roundtrip-123", "nested": "value"}
    token = secret_box.encrypt_json(data)
    assert "sk-roundtrip" not in token
    assert secret_box.decrypt_json(token) == data


def test_decrypts_values_encrypted_before_the_cryptography_upgrade():
    assert secret_box.decrypt_json(TOKEN_FROM_CRYPTOGRAPHY_49) == {
        "api_key_primary": "sk-legacy-49-roundtrip"
    }


def test_wrong_key_is_reported_not_crashing(monkeypatch):
    from cryptography.fernet import Fernet

    monkeypatch.setenv(secret_box.ENV_VAR, Fernet.generate_key().decode())
    with pytest.raises(secret_box.SecretBoxUnavailable):
        secret_box.decrypt_json(TOKEN_FROM_CRYPTOGRAPHY_49)


def test_key_validation():
    secret_box.validate_key(KEY)
    with pytest.raises(ValueError):
        secret_box.validate_key("not-a-fernet-key")
