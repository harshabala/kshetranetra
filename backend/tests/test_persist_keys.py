"""Secrets-off-disk mode: PERSIST_KEYS_TO_DISK=false / production defaults."""

import json
from unittest.mock import patch

import pytest


@pytest.fixture(autouse=True)
def _reset_runtime_overlays():
    from app.services.llm_runtime_config import clear_memory_overlay as clear_llm_overlay
    from app.services.media_runtime_config import clear_memory_overlay as clear_media_overlay

    clear_llm_overlay()
    clear_media_overlay()
    yield
    clear_llm_overlay()
    clear_media_overlay()


@pytest.fixture
def disable_disk_persist(monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "persist_keys_to_disk", False)


def _set_minimum_production_env(monkeypatch):
    """Satisfy the fail-closed production validator for unrelated controls."""
    monkeypatch.setenv("JWT_SECRET", "a-production-jwt-secret-that-is-not-a-placeholder")
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("S3_BUCKET", "kn-media")
    monkeypatch.setenv("S3_ACCESS_KEY_ID", "access-key")
    monkeypatch.setenv("S3_SECRET_ACCESS_KEY", "secret-key")
    monkeypatch.setenv("SETTINGS_ENCRYPTION_KEY", "L0fz0n7xGxN2c0pZ7YzH1q3m4Yl1bqVvX0j8H9yq3Zk=")


def test_production_defaults_persist_keys_false(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("REDIS_URL", "redis://:redis-password@redis:6379/0")
    monkeypatch.setenv("CORS_ORIGINS", "https://app.example.com")
    _set_minimum_production_env(monkeypatch)
    monkeypatch.delenv("PERSIST_KEYS_TO_DISK", raising=False)

    from app.config import Settings

    assert Settings().persist_keys_to_disk is False


def test_persist_keys_env_override(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("REDIS_URL", "redis://:redis-password@redis:6379/0")
    monkeypatch.setenv("CORS_ORIGINS", "https://app.example.com")
    _set_minimum_production_env(monkeypatch)
    monkeypatch.setenv("PERSIST_KEYS_TO_DISK", "true")

    from app.config import Settings

    assert Settings().persist_keys_to_disk is True


def test_llm_ignores_disk_keys_when_persist_disabled(disable_disk_persist, tmp_path, monkeypatch):
    from app.config import settings
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    config_file.write_text(
        json.dumps(
            {
                "provider": "gemini",
                "model": "gemini-2.0-flash",
                "api_key_primary": "disk-secret-key",
                "api_key_secondary": "disk-secondary",
            }
        ),
        encoding="utf-8",
    )
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)
    monkeypatch.setattr(settings, "llm_provider", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "env-secret-key")

    cfg = llm_runtime_config.get_resolved_config()
    assert cfg.api_key_primary == "env-secret-key"
    assert cfg.api_key_primary != "disk-secret-key"
    assert cfg.api_key_secondary == ""
    assert cfg.source == "env"


def test_llm_update_provider_in_memory_without_disk_write(
    disable_disk_persist, client, admin_headers, tmp_path, monkeypatch
):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)

    with patch("app.routers.settings.probe_llm_generation", return_value=(True, None)):
        with patch("app.routers.settings.check_provider_reachable", return_value=(True, None)):
            resp = client.put(
                "/api/settings/llm",
                headers=admin_headers,
                json={"provider": "openrouter", "model": "meta-llama/llama-3.1-8b-instruct:free"},
            )

    assert resp.status_code == 200
    assert resp.json()["provider"] == "openrouter"
    assert not config_file.exists()

    cfg = llm_runtime_config.get_resolved_config()
    assert cfg.provider == "openrouter"
    assert cfg.source == "runtime"


def test_llm_put_rejects_api_keys_when_persist_disabled(
    disable_disk_persist, client, admin_headers, tmp_path, monkeypatch
):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/llm",
        headers=admin_headers,
        json={
            "provider": "gemini",
            "model": "gemini-2.0-flash",
            "api_key_primary": "should-not-persist",
        },
    )
    assert resp.status_code == 503
    assert "cannot be stored" in resp.json()["detail"].lower()
    assert not config_file.exists()


def test_media_ignores_disk_keys_when_persist_disabled(disable_disk_persist, tmp_path, monkeypatch):
    from app.config import settings
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    config_file.write_text(
        json.dumps({"image": {"provider": "openai", "api_key": "disk-image-key"}}),
        encoding="utf-8",
    )
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)
    monkeypatch.setattr(settings, "image_provider", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "env-image-key")

    cfg = media_runtime_config.get_resolved_image_config()
    assert cfg.api_key == "env-image-key"
    assert cfg.api_key != "disk-image-key"
    assert cfg.source == "env"


def test_media_update_provider_in_memory_without_disk_write(
    disable_disk_persist, client, admin_headers, tmp_path, monkeypatch
):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/image",
        headers=admin_headers,
        json={"provider": "mock"},
    )
    assert resp.status_code == 200
    assert resp.json()["provider"] == "mock"
    assert not config_file.exists()

    cfg = media_runtime_config.get_resolved_image_config()
    assert cfg.provider == "mock"
    assert cfg.source == "runtime"


def test_media_put_rejects_api_keys_when_persist_disabled(
    disable_disk_persist, client, admin_headers, tmp_path, monkeypatch
):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/image",
        headers=admin_headers,
        json={"provider": "openai", "api_key": "should-not-persist"},
    )
    assert resp.status_code == 503
    assert "cannot be stored" in resp.json()["detail"].lower()
    assert not config_file.exists()
