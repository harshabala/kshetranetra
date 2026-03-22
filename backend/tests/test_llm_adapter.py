import json
from unittest.mock import patch

import pytest

from app.services.llm_adapter import LLMAdapter


def test_adapter_complete_returns_structured_output():
    mock_response_content = json.dumps({"countries": [{"iso_code": "IND", "name": "India"}]})

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.return_value.choices = [
            type("Choice", (), {"message": type("Msg", (), {"content": mock_response_content})()})()
        ]

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        result = adapter.complete(
            messages=[{"role": "user", "content": "Parse this scenario"}],
        )
        assert "countries" in result
        assert result["countries"][0]["iso_code"] == "IND"


def test_adapter_retries_on_malformed_output():
    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        bad_response = type("Choice", (), {"message": type("Msg", (), {"content": "not json"})()})()
        mock_completion.return_value.choices = [bad_response]

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        with pytest.raises(ValueError, match="Failed to get valid JSON"):
            adapter.complete(messages=[{"role": "user", "content": "test"}])
