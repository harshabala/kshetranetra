"""Tests for SSRF protection and safe-fetch helper (SEC-KN-01)."""

from __future__ import annotations
from unittest.mock import patch

import pytest
import httpx

from app.services.safe_fetch import (
    SSRFProtectionError,
    safe_fetch_text,
    validate_url,
)
from app.services.ingestion.rss import _default_fetch_text as rss_default_fetch
from app.services.ingestion.news import NewsContextRetriever
from app.services.image_gen import _download_image_url
from app.services.video_gen import download_remote_clip


def test_refuse_non_https():
    with pytest.raises((SSRFProtectionError, ValueError), match="(?i)https"):
        validate_url("http://example.com/feed.xml")
    with pytest.raises((SSRFProtectionError, ValueError)):
        validate_url("file:///etc/passwd")


@pytest.mark.parametrize(
    "blocked_url",
    [
        "https://127.0.0.1/feed.xml",
        "https://127.0.0.1:443/",
        "https://localhost/feed.xml",
        "https://169.254.169.254/latest/meta-data/",
        "https://10.0.0.1/internal",
        "https://192.168.1.1/admin",
        "https://172.16.0.5/api",
        "https://100.64.0.1/cgnat",
    ],
)
def test_refuse_loopback_metadata_and_private_ips(blocked_url: str):
    with pytest.raises((SSRFProtectionError, ValueError)):
        validate_url(blocked_url)
    with pytest.raises((SSRFProtectionError, ValueError)):
        safe_fetch_text(blocked_url)


def test_refuse_redirect_to_loopback_or_metadata():
    # Redirect hop to 127.0.0.1
    redirect_to_loopback = httpx.Response(
        302,
        headers={"Location": "https://127.0.0.1/secret"},
        request=httpx.Request("GET", "https://safe-news.example.com/feed"),
    )

    with patch("httpx.Client.send", return_value=redirect_to_loopback):
        with pytest.raises((SSRFProtectionError, ValueError)):
            safe_fetch_text("https://safe-news.example.com/feed")

    # Redirect hop to metadata service
    redirect_to_metadata = httpx.Response(
        302,
        headers={"Location": "https://169.254.169.254/latest/meta-data"},
        request=httpx.Request("GET", "https://safe-news.example.com/meta"),
    )

    with patch("httpx.Client.send", return_value=redirect_to_metadata):
        with pytest.raises((SSRFProtectionError, ValueError)):
            safe_fetch_text("https://safe-news.example.com/meta")


def test_services_use_safe_fetch():
    # RSS fetcher must refuse 127.0.0.1 and 169.254.169.254
    with pytest.raises((SSRFProtectionError, ValueError)):
        rss_default_fetch("https://127.0.0.1/rss.xml")
    with pytest.raises((SSRFProtectionError, ValueError)):
        rss_default_fetch("https://169.254.169.254/rss.xml")

    # NewsContextRetriever must refuse 127.0.0.1
    with pytest.raises((SSRFProtectionError, ValueError)):
        NewsContextRetriever._default_fetch_text("https://127.0.0.1/news")
    with pytest.raises((SSRFProtectionError, ValueError)):
        NewsContextRetriever._default_fetch_json("https://169.254.169.254/v2/news", {}, {})

    # Image gen download must refuse 127.0.0.1
    with pytest.raises((SSRFProtectionError, ValueError)):
        _download_image_url("https://127.0.0.1/pic.png")

    # Video gen download must refuse 169.254.169.254
    with pytest.raises((SSRFProtectionError, ValueError)):
        download_remote_clip("https://169.254.169.254/video.mp4")

