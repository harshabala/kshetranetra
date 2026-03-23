from __future__ import annotations

from collections.abc import Callable, Iterable
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from html import unescape
from typing import Any
from urllib.parse import urlparse
import xml.etree.ElementTree as ET

import httpx

from app.services.ingestion.base import NewsArticleRecord, normalize_url, strip_html

FetchText = Callable[[str], str]


def _default_fetch_text(url: str) -> str:
    response = httpx.get(url, follow_redirects=True, timeout=15.0)
    response.raise_for_status()
    return response.text


def fetch_rss_feed(feed_url: str, fetch_text: FetchText | None = None) -> list[NewsArticleRecord]:
    return parse_rss_feed((fetch_text or _default_fetch_text)(feed_url), feed_url)


def parse_rss_feed(xml_text: str, source_url: str) -> list[NewsArticleRecord]:
    root = ET.fromstring(xml_text)
    items: list[NewsArticleRecord] = []

    if root.tag.endswith("rss"):
        channel = _find_first_child(root, "channel")
        if channel is None:
            channel = root
        source_name = _text(channel, "title") or _hostname(source_url)
        for item in _iter_children(channel, "item"):
            items.append(_parse_rss_item(item, source_name, source_url))
        return _dedupe_items(items)

    if root.tag.endswith("feed"):
        source_name = _text(root, "title") or _hostname(source_url)
        for entry in _iter_children(root, "entry"):
            items.append(_parse_atom_entry(entry, source_name, source_url))
        return _dedupe_items(items)

    return items


def _parse_rss_item(item: ET.Element, source_name: str, source_url: str) -> NewsArticleRecord:
    title = strip_html(_text(item, "title"))
    link = normalize_url(_text(item, "link") or source_url)
    summary = strip_html(_text(item, "description") or _text(item, "summary"))
    content = strip_html(_text(item, "{*}encoded") or _text(item, "content"))
    published_at = _parse_date(_text(item, "pubDate") or _text(item, "published") or _text(item, "updated"))

    return NewsArticleRecord(
        source_name=source_name,
        source_kind="rss",
        source_url=source_url,
        title=title or "Untitled article",
        url=link or source_url,
        summary=summary,
        content=content,
        published_at=published_at,
        raw={"xml": ET.tostring(item, encoding="unicode")},
    )


def _parse_atom_entry(entry: ET.Element, source_name: str, source_url: str) -> NewsArticleRecord:
    title = strip_html(_text(entry, "title"))
    link = _atom_link(entry) or source_url
    summary = strip_html(_text(entry, "summary"))
    content = strip_html(_text(entry, "content"))
    published_at = _parse_date(_text(entry, "published") or _text(entry, "updated"))

    return NewsArticleRecord(
        source_name=source_name,
        source_kind="rss",
        source_url=source_url,
        title=title or "Untitled article",
        url=normalize_url(link),
        summary=summary,
        content=content,
        published_at=published_at,
        raw={"xml": ET.tostring(entry, encoding="unicode")},
    )


def _parse_date(value: str | None) -> datetime | None:
    if not value:
        return None

    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        try:
            parsed = parsedate_to_datetime(value)
        except (TypeError, ValueError):
            return None

    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def _text(node: ET.Element, name: str) -> str:
    local_name = name.split("}", 1)[-1] if name.startswith("{*}") else name
    for child in _iter_children(node, local_name):
        if child.text and child.text.strip():
            return unescape(child.text.strip())
    return ""


def _atom_link(entry: ET.Element) -> str:
    for link in entry.findall("./{*}link"):
        href = link.attrib.get("href")
        if href:
            return href
    return ""


def _hostname(url: str) -> str:
    parsed = urlparse(url)
    return parsed.netloc or url


def _iter_children(node: ET.Element, local_name: str) -> Iterable[ET.Element]:
    for child in list(node):
        if child.tag.split("}", 1)[-1] == local_name:
            yield child


def _find_first_child(node: ET.Element, local_name: str) -> ET.Element | None:
    return next(iter(_iter_children(node, local_name)), None)


def _dedupe_items(items: list[NewsArticleRecord]) -> list[NewsArticleRecord]:
    seen: set[str] = set()
    deduped: list[NewsArticleRecord] = []
    for item in items:
        key = item.dedupe_key()
        if key in seen:
            continue
        seen.add(key)
        deduped.append(item)
    return deduped
