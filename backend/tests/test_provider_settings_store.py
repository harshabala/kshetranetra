"""Shared (DB-backed) provider settings: cross-worker visibility and encryption."""

import pytest
from cryptography.fernet import Fernet

from app.database import SessionLocal
from app.models.provider_settings import ProviderSettings
from app.services import provider_settings_store as store


@pytest.fixture(autouse=True)
def _isolated_store(monkeypatch):
    monkeypatch.setattr("app.config.settings.persist_keys_to_disk", False)
    monkeypatch.setenv("SETTINGS_ENCRYPTION_KEY", Fernet.generate_key().decode())
    for kind in ("llm", "media"):
        store.delete(kind)
    yield
    for kind in ("llm", "media"):
        store.delete(kind)
    store.clear_cache()


def _raw_row(kind: str) -> ProviderSettings | None:
    db = SessionLocal()
    try:
        row = db.get(ProviderSettings, kind)
        if row is not None:
            db.expunge(row)
        return row
    finally:
        db.close()


def test_llm_keys_are_encrypted_at_rest_and_readable_by_other_workers():
    from app.services.llm_runtime_config import get_resolved_config, update_runtime_config

    update_runtime_config(provider="openai", model="gpt-4o-mini", api_key_primary="sk-test-primary-123456")

    row = _raw_row("llm")
    assert row is not None and row.version == 1
    assert "sk-test-primary" not in str(row.payload)
    assert "sk-test-primary" not in (row.encrypted_secrets or "")

    store.clear_cache()  # simulate a different worker process
    cfg = get_resolved_config()
    assert cfg.provider == "openai"
    assert cfg.api_key_primary == "sk-test-primary-123456"
    assert cfg.source == "runtime"


def test_worker_cache_picks_up_a_new_version_after_ttl(monkeypatch):
    from app.services.llm_runtime_config import get_resolved_config, update_runtime_config

    update_runtime_config(provider="openai", model="gpt-4o-mini")
    assert get_resolved_config().model == "gpt-4o-mini"

    # Another worker writes a new version directly in the database.
    db = SessionLocal()
    try:
        row = db.get(ProviderSettings, "llm")
        row.payload = {**row.payload, "model": "gpt-4.1"}
        row.version += 1
        db.commit()
    finally:
        db.close()

    assert get_resolved_config().model == "gpt-4o-mini"  # still within TTL
    monkeypatch.setattr(store, "CACHE_TTL_SECONDS", 0.0)
    assert get_resolved_config().model == "gpt-4.1"


def test_media_keys_encrypted_and_env_remains_fallback(monkeypatch):
    from app.services.media_runtime_config import (
        get_resolved_image_config,
        update_image_runtime_config,
    )

    monkeypatch.setattr("app.config.settings.image_provider", "mock")
    assert get_resolved_image_config().source == "env"

    update_image_runtime_config(provider="openai", api_key="sk-image-key-abcdef123")
    row = _raw_row("media")
    assert "sk-image-key" not in str(row.payload)
    store.clear_cache()
    cfg = get_resolved_image_config()
    assert cfg.provider == "openai" and cfg.api_key == "sk-image-key-abcdef123"


def test_keys_refused_without_encryption_key(monkeypatch):
    from app.services.llm_runtime_config import (
        RuntimeConfigPersistDisabledError,
        update_runtime_config,
    )

    monkeypatch.delenv("SETTINGS_ENCRYPTION_KEY")
    with pytest.raises(RuntimeConfigPersistDisabledError):
        update_runtime_config(provider="openai", model="gpt-4o-mini", api_key_primary="sk-nope-123456789")
    assert _raw_row("llm") is None


def test_rotated_encryption_key_degrades_to_env_keys(monkeypatch):
    from app.services.llm_runtime_config import get_resolved_config, update_runtime_config

    update_runtime_config(provider="openai", model="gpt-4o-mini", api_key_primary="sk-old-key-123456789")
    monkeypatch.setenv("SETTINGS_ENCRYPTION_KEY", Fernet.generate_key().decode())
    monkeypatch.setenv("OPENAI_API_KEY", "sk-env-fallback-123456")
    store.clear_cache()
    assert get_resolved_config().api_key_primary == "sk-env-fallback-123456"
