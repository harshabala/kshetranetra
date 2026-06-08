from app.services.llm_health import format_llm_error_for_user


def test_format_llm_error_quota():
    exc = RuntimeError(
        "LLM request failed: RateLimitError quota exceeded for gemini-2.0-flash. Please retry in 54s."
    )
    message = format_llm_error_for_user(exc)
    assert "quota" in message.lower()
    assert "secondary" in message.lower()


def test_format_llm_error_auth():
    message = format_llm_error_for_user(RuntimeError("LLM API error: 401 unauthorized"))
    assert "api key" in message.lower()