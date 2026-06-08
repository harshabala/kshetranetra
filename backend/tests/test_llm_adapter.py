import json
import logging
from unittest.mock import patch

import litellm
import pytest

from app.services.llm_adapter import LLMAdapter


def test_adapter_complete_returns_structured_output():
    mock_response_content = json.dumps({"countries": [{"iso_code": "IND", "name": "India"}]})

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.return_value = type(
            "Response",
            (),
            {
                "choices": [
                    type(
                        "Choice",
                        (),
                        {"message": type("Msg", (), {"content": mock_response_content})()},
                    )()
                ],
                "usage": type("Usage", (), {"total_tokens": 842})(),
            },
        )()

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        result = adapter.complete(
            messages=[{"role": "user", "content": "Parse this scenario"}],
        )
        assert "countries" in result
        assert result["countries"][0]["iso_code"] == "IND"
        assert result["_llm_usage"]["total_tokens"] == 842


def test_adapter_retries_on_malformed_output():
    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        bad_response = type("Choice", (), {"message": type("Msg", (), {"content": "not json"})()})()
        mock_completion.return_value.choices = [bad_response]

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        with pytest.raises(ValueError, match="Failed to get valid JSON"):
            adapter.complete(messages=[{"role": "user", "content": "test"}])


def test_gemini_resolve_model_adds_prefix():
    adapter = LLMAdapter(provider="gemini", model="gemini-2.0-flash")
    assert adapter.model == "gemini/gemini-2.0-flash"


def test_gemini_resolve_model_preserves_existing_prefix():
    adapter = LLMAdapter(provider="gemini", model="gemini/gemini-2.0-flash")
    assert adapter.model == "gemini/gemini-2.0-flash"


def test_adapter_fails_over_to_secondary_on_rate_limit():
    mock_response_content = json.dumps({"valid": True})
    rate_limit_error = litellm.exceptions.APIError(
        message="Rate limit exceeded",
        llm_provider="gemini",
        model="gemini/gemini-2.0-flash",
        status_code=429,
    )

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = [
            rate_limit_error,
            type(
                "Response",
                (),
                {
                    "choices": [
                        type(
                            "Choice",
                            (),
                            {"message": type("Msg", (), {"content": mock_response_content})()},
                        )()
                    ]
                },
            )(),
        ]

        adapter = LLMAdapter(
            provider="gemini",
            model="gemini-2.0-flash",
            api_key="primary-key",
            api_key_secondary="secondary-key",
        )
        result = adapter.complete(messages=[{"role": "user", "content": "ping"}])

    assert result["valid"] is True
    assert mock_completion.call_count == 2
    assert mock_completion.call_args_list[0].kwargs["api_key"] == "primary-key"
    assert mock_completion.call_args_list[1].kwargs["api_key"] == "secondary-key"


def test_adapter_complete_logs_structured_fields(caplog):
    mock_response_content = json.dumps({"valid": True})

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.return_value.choices = [
            type("Choice", (), {"message": type("Msg", (), {"content": mock_response_content})()})()
        ]

        adapter = LLMAdapter(
            provider="anthropic",
            model="claude-sonnet-4-20250514",
            api_key="test-key",
        )
        with caplog.at_level(logging.INFO, logger="app.services.llm_adapter"):
            adapter.complete(messages=[{"role": "user", "content": "ping"}])

    started = next(r for r in caplog.records if r.message == "LLM complete request started")
    succeeded = next(r for r in caplog.records if r.message == "LLM complete request succeeded")

    assert getattr(started, "llm_provider") == "anthropic"
    assert getattr(started, "llm_model") == "claude-sonnet-4-20250514"
    assert getattr(started, "llm_operation") == "complete"
    assert getattr(started, "message_count") == 1
    assert getattr(succeeded, "duration_ms") is not None