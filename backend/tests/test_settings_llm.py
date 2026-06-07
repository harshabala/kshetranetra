from unittest.mock import patch

import httpx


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


@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_engine_ready_true_when_ollama_reachable_no_key(mock_ping, client, auth_headers, monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "ollama")
    monkeypatch.setenv("LLM_API_KEY", "")
    from app.config import Settings

    with patch("app.routers.settings.settings", Settings()):
        resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["engine_ready"] is True


@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_get_llm_settings_reachable_when_ping_ok(mock_ping, client, auth_headers):
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["reachable"] is True
    assert body["reachable_error"] is None
    mock_ping.assert_called_once()


@patch(
    "app.routers.settings.check_provider_reachable",
    return_value=(False, "Provider unreachable: connection refused"),
)
def test_get_llm_settings_unreachable_with_error(mock_ping, client, auth_headers):
    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["reachable"] is False
    assert "connection refused" in body["reachable_error"]
    mock_ping.assert_called_once()


def test_effective_api_key_reads_gemini_env(monkeypatch):
    from app.routers.settings import _effective_api_key

    monkeypatch.setenv("GEMINI_API_KEY", "gemini-test-key")
    assert _effective_api_key("gemini", "") == "gemini-test-key"
    assert _effective_api_key("openai", "sk-openai") == "sk-openai"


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