from unittest.mock import patch

import httpx


def test_put_llm_settings_requires_auth(client):
    resp = client.put(
        "/api/settings/llm",
        json={"provider": "ollama", "model": "llama3.1"},
    )
    assert resp.status_code == 401


def test_get_llm_settings_public_without_auth(client):
    resp = client.get("/api/settings/llm")
    assert resp.status_code == 200
    body = resp.json()
    assert "provider" in body
    assert "engine_ready" in body


def test_get_llm_settings_returns_config(client, auth_headers):
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert "provider" in body
    assert "model" in body
    assert "api_key_set" in body
    assert "recognised" in body
    assert "reachable" in body
    assert "reachable_error" in body
    assert "engine_ready" in body


@patch("app.routers.settings.get_resolved_config")
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_engine_ready_true_when_composer_reachable_no_probe(mock_ping, mock_cfg, client, auth_headers):
    from app.services.llm_runtime_config import ResolvedLLMConfig

    mock_cfg.return_value = ResolvedLLMConfig(
        provider="composer",
        model="grok-composer",
        api_key_primary="",
        api_key_secondary="",
        base_url=None,
        source="env",
    )
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["engine_ready"] is True


@patch("app.routers.settings.get_resolved_config")
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_engine_ready_true_when_ollama_reachable_no_key(mock_ping, mock_cfg, client, auth_headers):
    from app.services.llm_runtime_config import ResolvedLLMConfig

    mock_cfg.return_value = ResolvedLLMConfig(
        provider="ollama",
        model="llama3.1",
        api_key_primary="",
        api_key_secondary="",
        base_url=None,
        source="env",
    )
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["engine_ready"] is True


@patch("app.routers.settings.probe_llm_generation", return_value=(True, None))
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_get_llm_settings_reachable_when_ping_ok(mock_ping, mock_gen, client, auth_headers):
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["reachable"] is True
    assert body["reachable_error"] is None
    mock_ping.assert_called_once()


@patch("app.routers.settings.probe_llm_generation", return_value=(False, "Provider unreachable"))
@patch(
    "app.routers.settings.check_provider_reachable",
    return_value=(False, "Provider unreachable: connection refused"),
)
def test_get_llm_settings_unreachable_with_error(mock_ping, mock_gen, client, auth_headers):
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["reachable"] is False
    assert "connection refused" in body["reachable_error"]
    mock_ping.assert_called_once()


def test_resolve_base_url_ignores_stale_groq_url_for_gemini():
    from app.services.llm_runtime_config import resolve_base_url

    assert resolve_base_url("gemini", "https://api.groq.com/openai/v1") is None
    assert resolve_base_url("groq", "https://api.groq.com/openai/v1") == "https://api.groq.com/openai/v1"
    assert resolve_base_url("groq", "https://openrouter.ai/api/v1") == "https://api.groq.com/openai/v1"


def test_effective_api_key_reads_gemini_env(monkeypatch):
    from app.services.llm_runtime_config import _effective_env_api_key

    monkeypatch.setenv("GEMINI_API_KEY", "gemini-test-key")
    assert _effective_env_api_key("gemini") == "gemini-test-key"


@patch("app.routers.settings.probe_llm_generation", return_value=(True, None))
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_put_llm_settings_persists_keys(mock_ping, mock_gen, client, admin_headers, tmp_path, monkeypatch):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/llm",
        headers=admin_headers,
        json={
            "provider": "gemini",
            "model": "gemini-2.0-flash",
            "api_key_primary": "primary-secret-key",
            "api_key_secondary": "secondary-secret-key",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["provider"] == "gemini"
    assert body["api_key_primary_set"] is True
    assert body["api_key_secondary_set"] is True
    assert body["api_key_primary_masked"] is not None
    assert "primary" not in (body["api_key_primary_masked"] or "")
    mock_ping.assert_called()


def test_put_llm_settings_rejects_internal_base_url(client, admin_headers, tmp_path, monkeypatch):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/llm",
        headers=admin_headers,
        json={
            "provider": "groq",
            "model": "llama-3.1-8b-instant",
            "base_url": "https://169.254.169.254/latest/meta-data",
        },
    )
    assert resp.status_code == 400
    assert "Invalid base_url" in resp.json()["detail"]


def test_put_llm_settings_rejects_private_ip_base_url(client, admin_headers, tmp_path, monkeypatch):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)

    resp = client.put(
        "/api/settings/llm",
        headers=admin_headers,
        json={
            "provider": "openrouter",
            "model": "meta-llama/llama-3.1-8b-instruct",
            "base_url": "https://10.0.0.1/v1",
        },
    )
    assert resp.status_code == 400
    assert "Invalid base_url" in resp.json()["detail"]


def test_check_provider_reachable_recognises_gemini():
    from app.routers.settings import _RECOGNISED_PROVIDERS, check_provider_reachable

    assert "gemini" in _RECOGNISED_PROVIDERS

    mock_response = httpx.Response(200, request=httpx.Request("GET", "https://example.com"))
    with patch("app.routers.settings.httpx.get", return_value=mock_response):
        reachable, error = check_provider_reachable(
            "gemini",
            "gemini-2.0-flash",
            "test-api-key",
            None,
        )

    assert reachable is True
    assert error is None

def test_non_admin_cannot_change_global_provider_settings(client, auth_headers):
    """Provider config is global: an ordinary player must not swap keys or endpoints."""
    for path, payload in (
        ("/api/settings/llm", {"provider": "openai", "model": "gpt-4o-mini", "api_key_primary": "sk-attacker"}),
        ("/api/settings/image", {"provider": "mock"}),
        ("/api/settings/video", {"provider": "mock"}),
    ):
        resp = client.put(path, json=payload, headers=auth_headers)
        assert resp.status_code == 403, (path, resp.text)

    for path in (
        "/api/settings/llm/test",
        "/api/settings/llm/models/scan",
        "/api/settings/llm/models/apply-recommended",
    ):
        resp = client.post(path, json={}, headers=auth_headers)
        assert resp.status_code == 403, (path, resp.text)


def test_public_model_catalog_scan_requires_admin(client, auth_headers):
    assert client.get("/api/settings/llm/models?scan=true").status_code == 403
    assert (
        client.get("/api/settings/llm/models?scan=true", headers=auth_headers).status_code
        == 403
    )


def test_masked_keys_never_reveal_a_prefix():
    from app.services.llm_runtime_config import _mask_key as mask_llm
    from app.services.media_runtime_config import _mask_key as mask_media

    for mask in (mask_llm, mask_media):
        masked = mask("sk-proj-abcdefghijklmnop1234")
        assert masked is not None
        assert "sk-" not in masked
        assert masked.endswith("1234")
        assert mask("short-key") == "••••••••"


@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_public_status_reuses_recent_reachability_ping(mock_ping, client):
    client.get("/api/settings/llm")
    client.get("/api/settings/llm")
    assert mock_ping.call_count == 1
