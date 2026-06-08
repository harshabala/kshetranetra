from app.services.llm_catalog import (
    _classify_probe_error,
    _quota_is_zero,
    detect_key_format,
)
from app.services.llm_runtime_config import normalize_model_id


def test_normalize_model_id_strips_gemini_prefix():
    assert normalize_model_id("gemini", "gemini/gemini-2.0-flash") == "gemini-2.0-flash"


def test_detect_key_format_gemini_express():
    assert detect_key_format("gemini", "AQ.Abcd1234") == "gemini_express"


def test_detect_key_format_gemini_ai_studio():
    assert detect_key_format("gemini", "AIzaSy1234") == "gemini_ai_studio"


def test_quota_is_zero_detected():
    body = "Quota exceeded limit: 0 for free tier"
    assert _quota_is_zero(body) is True


def test_classify_probe_error_quota_exhausted():
    result = _classify_probe_error(429, '{"error":{"message":"limit: 0 on free tier"}}')
    assert result.status == "quota_exhausted"
    assert result.availability_pct == 0