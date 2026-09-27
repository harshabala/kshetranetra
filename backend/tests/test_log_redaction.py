import logging

from app.logging_setup import SecretRedactionFilter, redact_secrets


def test_websocket_handshake_token_is_redacted():
    line = '127.0.0.1:5000 - "WebSocket /ws/wargame/abc?token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJlLXZhbHVl" [accepted]'
    redacted = redact_secrets(line)
    assert "eyJhbGci" not in redacted
    assert "token=[REDACTED]" in redacted


def test_provider_keys_and_bearer_headers_are_redacted():
    text = "call failed key=AIzaSyA1234567890abcdefghijk Authorization: Bearer abcdefghijklmnop sk-proj-abcdefghijklmnop"
    redacted = redact_secrets(text)
    assert "AIzaSy" not in redacted
    assert "abcdefghijklmnop" not in redacted
    assert "sk-proj" not in redacted


def test_filter_rewrites_formatted_record():
    record = logging.LogRecord(
        "uvicorn.error", logging.INFO, __file__, 1,
        '"%s %s" [accepted]', ("WebSocket", "/ws/alerts?token=secret-value-123"), None,
    )
    SecretRedactionFilter().filter(record)
    assert record.getMessage() == '"WebSocket /ws/alerts?token=[REDACTED]" [accepted]'


def test_plain_messages_are_untouched():
    record = logging.LogRecord("app", logging.INFO, __file__, 1, "turn %d resolved", (3,), None)
    SecretRedactionFilter().filter(record)
    assert record.getMessage() == "turn 3 resolved"
    assert record.args == (3,)
