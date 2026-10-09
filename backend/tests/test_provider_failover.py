"""Provider-level LLM failover and degradation status."""

import json
from unittest.mock import patch

import litellm
import pytest

from app.services.llm_adapter import LLMAdapter, get_last_llm_degradation
from app.services.llm_runtime_config import clear_memory_overlay, get_resolved_config, update_runtime_config


def _ok_response(payload: dict | None = None):
    content = json.dumps(payload or {"ok": True})
    return type(
        "Response",
        (),
        {
            "choices": [
                type(
                    "Choice",
                    (),
                    {"message": type("Msg", (), {"content": content})()},
                )()
            ],
            "usage": type("Usage", (), {"total_tokens": 12})(),
        },
    )()


def _api_error(status_code: int, message: str) -> litellm.exceptions.APIError:
    return litellm.exceptions.APIError(
        message=message,
        llm_provider="gemini",
        model="gemini/gemini-2.0-flash",
        status_code=status_code,
    )


def test_failover_order_primary_key_then_secondary_key():
    """Step 1→2: primary key, then secondary key on 429."""
    rate_limit = _api_error(429, "Rate limit exceeded")

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = [rate_limit, _ok_response({"step": "secondary_key"})]

        adapter = LLMAdapter(
            provider="gemini",
            model="gemini-2.0-flash",
            api_key="primary-key",
            api_key_secondary="secondary-key",
        )
        result = adapter.complete(messages=[{"role": "user", "content": "ping"}])

    assert result["step"] == "secondary_key"
    assert mock_completion.call_count == 2
    assert mock_completion.call_args_list[0].kwargs["api_key"] == "primary-key"
    assert mock_completion.call_args_list[1].kwargs["api_key"] == "secondary-key"
    assert adapter.last_degradation.degraded is False


def test_failover_to_fallback_provider_on_primary_5xx():
    """Step 3: alternate provider when primary keys are exhausted."""
    server_error = _api_error(503, "Service unavailable")

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = [
            server_error,
            _ok_response({"step": "fallback_provider"}),
        ]

        adapter = LLMAdapter(
            provider="gemini",
            model="gemini-2.0-flash",
            api_key="primary-key",
            fallback_provider="groq",
            fallback_model="llama-3.3-70b-versatile",
        )
        with patch.dict(
            "os.environ",
            {"GROQ_API_KEY": "groq-fallback-key"},
            clear=False,
        ):
            result = adapter.complete(messages=[{"role": "user", "content": "ping"}])

    assert result["step"] == "fallback_provider"
    assert mock_completion.call_count == 2
    assert mock_completion.call_args_list[1].kwargs["api_key"] == "groq-fallback-key"
    assert "openai/llama-3.3-70b-versatile" in mock_completion.call_args_list[1].kwargs["model"]

    assert adapter.last_degradation.degraded is True
    assert adapter.last_degradation.active_provider == "groq"
    assert adapter.last_degradation.configured_provider == "gemini"
    assert "fallback provider" in (adapter.last_degradation.message or "").lower()

    global_status = get_last_llm_degradation()
    assert global_status.degraded is True
    assert global_status.active_provider == "groq"


def test_failover_to_fallback_provider_on_timeout():
    timeout_error = litellm.exceptions.Timeout(
        message="Request timed out",
        model="gemini/gemini-2.0-flash",
        llm_provider="gemini",
    )

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = [timeout_error, _ok_response({"recovered": True})]

        adapter = LLMAdapter(
            provider="gemini",
            model="gemini-2.0-flash",
            api_key="primary-key",
            fallback_provider="openrouter",
            fallback_model="meta-llama/llama-3.1-8b-instruct:free",
        )
        with patch.dict(
            "os.environ",
            {"OPENROUTER_API_KEY": "openrouter-key"},
            clear=False,
        ):
            result = adapter.complete(messages=[{"role": "user", "content": "ping"}])

    assert result["recovered"] is True
    assert adapter.last_degradation.degraded is True
    assert adapter.last_degradation.active_provider == "openrouter"


def test_no_provider_failover_without_fallback_configured():
    server_error = _api_error(500, "Internal server error")

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = [server_error]

        adapter = LLMAdapter(
            provider="gemini",
            model="gemini-2.0-flash",
            api_key="primary-key",
        )
        with pytest.raises(RuntimeError, match="LLM request failed"):
            adapter.complete(messages=[{"role": "user", "content": "ping"}])

    assert mock_completion.call_count == 1


def test_runtime_config_persists_fallback_provider(tmp_path, monkeypatch):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)
    clear_memory_overlay()

    update_runtime_config(
        provider="gemini",
        model="gemini-2.5-flash",
        fallback_provider="groq",
        fallback_model="llama-3.3-70b-versatile",
    )
    cfg = get_resolved_config()
    assert cfg.fallback_provider == "groq"
    assert cfg.fallback_model == "llama-3.3-70b-versatile"


@patch("app.routers.settings.probe_llm_generation", return_value=(True, None))
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_settings_status_exposes_degradation_fields(mock_ping, mock_gen, client, auth_headers):
    from app.services.llm_adapter import LLMDegradationStatus, _set_last_degradation

    _set_last_degradation(
        LLMDegradationStatus(
            degraded=True,
            active_provider="groq",
            configured_provider="gemini",
            message="Primary provider (gemini) is unavailable. Responses are using fallback provider (groq).",
        )
    )

    resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["degraded"] is True
    assert body["active_provider"] == "groq"
    assert body["provider"] == body.get("provider")
    assert "fallback provider" in (body.get("message") or "").lower()


@patch("app.routers.settings.probe_llm_generation", return_value=(True, None))
@patch("app.routers.settings.check_provider_reachable", return_value=(True, None))
def test_put_llm_settings_accepts_fallback_provider(
    mock_ping,
    mock_gen,
    client,
    admin_headers,
    tmp_path,
    monkeypatch,
):
    from app.services import llm_runtime_config

    config_file = tmp_path / "llm_runtime_config.json"
    monkeypatch.setattr(llm_runtime_config, "_CONFIG_PATH", config_file)
    clear_memory_overlay()

    resp = client.put(
        "/api/settings/llm",
        headers=admin_headers,
        json={
            "provider": "gemini",
            "model": "gemini-2.5-flash",
            "api_key_primary": "primary-secret-key",
            "fallback_provider": "groq",
            "fallback_model": "llama-3.3-70b-versatile",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["fallback_provider"] == "groq"
    assert body["fallback_model"] == "llama-3.3-70b-versatile"


def test_wargame_decide_returns_llm_degradation(client_db, db, auth_user):
    """Decide response includes degradation metadata when failover occurred."""
    from unittest.mock import MagicMock

    from app.services.llm_adapter import LLMDegradationStatus
    from tests.test_wargame import MOCK_SCENE_TURN_1, _create_ready_scenario, _mock_scene_turn_2

    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2 = _mock_scene_turn_2()

    mock_adapter = MagicMock()
    mock_adapter.last_degradation = LLMDegradationStatus(
        degraded=True,
        active_provider="groq",
        configured_provider="gemini",
        message="Primary provider (gemini) is unavailable. Responses are using fallback provider (groq).",
    )
    mock_adapter.complete.side_effect = [
        {**MOCK_SCENE_TURN_1, "_llm_usage": {"total_tokens": 50}},
        {**turn_2, "_llm_usage": {"total_tokens": 100}},
    ]

    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=mock_adapter):
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

        decide_resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1"},
            headers=auth_user["headers"],
        )
        assert decide_resp.status_code == 200, decide_resp.text
        body = decide_resp.json()
        assert body.get("llm_degradation") is not None
        assert body["llm_degradation"]["degraded"] is True
        assert body["llm_degradation"]["active_provider"] == "groq"
        assert "fallback provider" in (body["llm_degradation"].get("message") or "").lower()