from unittest.mock import patch

from app.services.media_runtime_config import (
    get_resolved_image_config,
    get_resolved_video_config,
    is_image_provider_wired,
    is_video_provider_wired,
    public_image_settings_payload,
)


def test_put_image_settings_requires_auth(client):
    resp = client.put(
        "/api/settings/image",
        json={"provider": "mock", "api_key": "secret"},
    )
    assert resp.status_code == 401


def test_put_video_settings_requires_auth(client):
    resp = client.put(
        "/api/settings/video",
        json={"provider": "mock", "api_key": "secret"},
    )
    assert resp.status_code == 401


def test_get_image_settings_public_without_auth(client):
    resp = client.get("/api/settings/image")
    assert resp.status_code == 200
    body = resp.json()
    assert "provider" in body
    assert "api_key_set" in body
    assert "max_per_session" in body
    assert "status" in body
    assert "media_ready" in body
    assert body["provider_wired"] is True


def test_get_video_settings_public_without_auth(client):
    resp = client.get("/api/settings/video")
    assert resp.status_code == 200
    body = resp.json()
    assert "provider" in body
    assert "api_key_set" in body
    assert "max_clips" in body
    assert "max_per_user_per_day" in body
    assert "status" in body
    assert "media_ready" in body
    assert body["provider_wired"] is True


def test_put_image_settings_persists_key(client, admin_headers, tmp_path, monkeypatch):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/image",
        headers=admin_headers,
        json={
            "provider": "openai",
            "api_key": "sk-image-secret-key",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["provider"] == "openai"
    assert body["api_key_set"] is True
    assert body["api_key_masked"] is not None
    assert "secret" not in (body["api_key_masked"] or "")
    assert body["status"] == "ready"
    assert body["media_ready"] is True

    cfg = get_resolved_image_config()
    assert cfg.provider == "openai"
    assert cfg.api_key == "sk-image-secret-key"
    assert cfg.source == "runtime"


def test_put_video_settings_persists_key(client, admin_headers, tmp_path, monkeypatch):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/video",
        headers=admin_headers,
        json={
            "provider": "sora",
            "api_key": "sk-video-secret-key",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["provider"] == "sora"
    assert body["api_key_set"] is True
    assert body["status"] == "ready"
    assert body["media_ready"] is True

    cfg = get_resolved_video_config()
    assert cfg.provider == "sora"
    assert cfg.api_key == "sk-video-secret-key"
    assert cfg.source == "runtime"


def test_put_image_settings_rejects_internal_base_url(client, admin_headers, tmp_path, monkeypatch):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/image",
        headers=admin_headers,
        json={
            "provider": "openai",
            "api_key": "sk-image-secret-key",
            "base_url": "https://192.168.0.1/v1",
        },
    )
    assert resp.status_code == 400
    assert "Invalid base_url" in resp.json()["detail"]


def test_put_video_settings_rejects_internal_base_url(client, admin_headers, tmp_path, monkeypatch):
    from app.services import media_runtime_config

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/video",
        headers=admin_headers,
        json={
            "provider": "sora",
            "api_key": "sk-video-secret-key",
            "base_url": "https://127.0.0.1/v1",
        },
    )
    assert resp.status_code == 400
    assert "Invalid base_url" in resp.json()["detail"]


def test_put_image_settings_rejects_unknown_provider(client, admin_headers):
    resp = client.put(
        "/api/settings/image",
        headers=admin_headers,
        json={"provider": "unknown-provider"},
    )
    assert resp.status_code == 400


def test_put_video_settings_rejects_unknown_provider(client, admin_headers):
    resp = client.put(
        "/api/settings/video",
        headers=admin_headers,
        json={"provider": "unknown-provider"},
    )
    assert resp.status_code == 400


def test_mock_image_provider_ready_without_key():
    with patch(
        "app.services.media_runtime_config.get_resolved_image_config",
    ) as mock_cfg:
        from app.services.media_runtime_config import ResolvedImageConfig

        mock_cfg.return_value = ResolvedImageConfig(
            provider="mock",
            api_key="",
            max_per_session=3,
            base_url=None,
            source="env",
        )
        payload = public_image_settings_payload()
    assert payload["status"] == "ready"
    assert payload["media_ready"] is True


def test_openai_image_requires_key_for_ready_status():
    with patch(
        "app.services.media_runtime_config.get_resolved_image_config",
    ) as mock_cfg:
        from app.services.media_runtime_config import ResolvedImageConfig

        mock_cfg.return_value = ResolvedImageConfig(
            provider="openai",
            api_key="",
            max_per_session=3,
            base_url=None,
            source="runtime",
        )
        payload = public_image_settings_payload()
    assert payload["status"] == "api_key_required"
    assert payload["media_ready"] is False


def test_effective_image_api_key_reads_openai_env(monkeypatch):
    from app.services.media_runtime_config import _effective_image_env_api_key

    monkeypatch.setenv("OPENAI_API_KEY", "openai-test-key")
    assert _effective_image_env_api_key("openai") == "openai-test-key"


def test_all_image_providers_are_wired():
    for provider in ("mock", "openai", "imagen", "flux", "replicate"):
        assert is_image_provider_wired(provider) is True


def test_all_video_providers_are_wired():
    for provider in ("mock", "veo", "sora", "fal"):
        assert is_video_provider_wired(provider) is True


def test_image_gen_uses_runtime_config(monkeypatch, tmp_path):
    from app.services import media_runtime_config
    from app.services.image_gen import create_image_adapter, MockImageProvider

    config_file = tmp_path / "media_runtime_config.json"
    monkeypatch.setattr(media_runtime_config, "_CONFIG_PATH", config_file)

    media_runtime_config.update_image_runtime_config(provider="mock")
    adapter = create_image_adapter()
    assert isinstance(adapter, MockImageProvider)