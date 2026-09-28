import socket
from unittest.mock import patch

import pytest

from app.services.url_safety import UnsafeURLError, validate_outbound_url


def _mock_public_dns(host: str, *args, **kwargs):
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 0))]


@pytest.mark.parametrize(
    "url",
    [
        "http://127.0.0.1/v1",
        "http://127.0.0.1:8080/v1",
        "https://127.0.0.1/v1",
        "https://localhost/v1",
        "https://10.0.0.1/v1",
        "https://172.16.0.1/v1",
        "https://192.168.1.1/v1",
        "https://169.254.169.254/latest/meta-data",
        "https://[::1]/v1",
        "https://[fe80::1]/v1",
        "https://metadata.google.internal/computeMetadata/v1",
        "https://service.local/v1",
        "https://cluster.internal/v1",
        "http://10.0.0.1/v1",
        "http://192.168.0.1/v1",
        "ftp://example.com/v1",
        "file:///etc/passwd",
    ],
)
def test_validate_outbound_url_blocks_unsafe_targets(url):
    with pytest.raises(UnsafeURLError):
        validate_outbound_url(url, allow_http_localhost=False)


@pytest.mark.parametrize(
    "url",
    [
        "https://93.184.216.34/v1",
        "https://8.8.8.8/v1",
    ],
)
def test_validate_outbound_url_allows_literal_public_ip_urls(url):
    assert validate_outbound_url(url, allow_http_localhost=False).startswith("https://")


@patch("app.services.url_safety.socket.getaddrinfo", side_effect=_mock_public_dns)
@pytest.mark.parametrize(
    "url",
    [
        "https://api.example.com/v1",
        "https://api.example.com:443/v1",
        "https://api.groq.com/openai/v1",
        "https://openrouter.ai/api/v1",
    ],
)
def test_validate_outbound_url_allows_public_https_hosts(mock_dns, url):
    assert validate_outbound_url(url, allow_http_localhost=False).startswith("https://")


def test_validate_outbound_url_allows_http_localhost_in_development():
    assert (
        validate_outbound_url("http://localhost:11434", allow_http_localhost=True)
        == "http://localhost:11434"
    )
    assert (
        validate_outbound_url("http://127.0.0.1:11434", allow_http_localhost=True)
        == "http://127.0.0.1:11434"
    )


def test_validate_outbound_url_blocks_http_localhost_outside_development():
    with pytest.raises(UnsafeURLError, match="only https URLs are allowed"):
        validate_outbound_url("http://localhost:11434", allow_http_localhost=False)


def test_validate_outbound_url_strips_trailing_slash():
    assert (
        validate_outbound_url("http://localhost:11434/", allow_http_localhost=True)
        == "http://localhost:11434"
    )


@patch("app.services.url_safety.socket.getaddrinfo")
def test_validate_outbound_url_blocks_hostname_resolving_to_private_ip(mock_dns):
    mock_dns.return_value = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.0.5", 0))]
    with pytest.raises(UnsafeURLError, match="private IP address"):
        validate_outbound_url("https://evil.example.com/v1", allow_http_localhost=False)


@patch("app.services.url_safety.socket.getaddrinfo")
def test_validate_outbound_url_blocks_hostname_resolving_to_metadata_ip(mock_dns):
    mock_dns.return_value = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("169.254.169.254", 0))]
    with pytest.raises(UnsafeURLError, match="cloud metadata IP address"):
        validate_outbound_url("https://metadata.example.com/v1", allow_http_localhost=False)


def test_validate_outbound_url_rejects_empty_url():
    with pytest.raises(UnsafeURLError, match="URL is required"):
        validate_outbound_url("   ")


def test_validate_outbound_url_rejects_missing_host():
    with pytest.raises(UnsafeURLError, match="scheme and host"):
        validate_outbound_url("https:///v1")

def test_request_time_check_catches_dns_rebinding(monkeypatch):
    """A host that resolved publicly at save time must be re-checked per call."""
    import socket

    import pytest

    from app.services import url_safety

    answers = iter(["93.184.216.34", "169.254.169.254"])

    def fake_getaddrinfo(host, *args, **kwargs):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (next(answers), 0))]

    monkeypatch.setattr(url_safety.socket, "getaddrinfo", fake_getaddrinfo)
    url_safety.validate_outbound_url("https://rebind.example")  # save time: public
    with pytest.raises(url_safety.UnsafeURLError, match="metadata"):
        url_safety.assert_safe_outbound_url("https://rebind.example")  # call time


def test_llm_adapter_refuses_to_call_a_rebound_base_url(monkeypatch):
    import socket
    from unittest.mock import patch

    import pytest

    from app.services import url_safety
    from app.services.llm_adapter import LLMAdapter

    monkeypatch.setattr(
        url_safety.socket,
        "getaddrinfo",
        lambda *a, **k: [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.0.5", 0))],
    )
    adapter = LLMAdapter(provider="openrouter", model="m", base_url="https://evil.example/v1")
    with patch("app.services.llm_adapter.litellm.completion") as completion:
        with pytest.raises(Exception):
            adapter.complete(messages=[{"role": "user", "content": "hi"}], system_prompt="s")
    completion.assert_not_called()


def test_allowlist_permits_explicit_local_provider(monkeypatch):
    import pytest

    from app.services import url_safety

    monkeypatch.setenv("ENVIRONMENT", "production")
    with pytest.raises(url_safety.UnsafeURLError):
        url_safety.validate_outbound_url("http://ollama.internal:11434")
    monkeypatch.setenv("OUTBOUND_URL_ALLOWLIST", "ollama.internal:11434")
    assert url_safety.validate_outbound_url("http://ollama.internal:11434") == "http://ollama.internal:11434"
    # Allowlisting is exact: a different port stays blocked.
    with pytest.raises(url_safety.UnsafeURLError):
        url_safety.validate_outbound_url("http://ollama.internal:8080")
