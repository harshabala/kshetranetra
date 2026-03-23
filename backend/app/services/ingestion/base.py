from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any, Iterable
from urllib.parse import urlsplit, urlunsplit
import re
from email.utils import parsedate_to_datetime


def normalize_terms(values: Iterable[str] | None) -> tuple[str, ...]:
    terms: list[str] = []
    for value in values or []:
      cleaned = re.sub(r"\s+", " ", str(value).strip()).lower()
      if cleaned:
          terms.append(cleaned)
    # Preserve order while de-duplicating.
    return tuple(dict.fromkeys(terms))


def normalize_url(url: str | None) -> str:
    if not url:
        return ""

    parsed = urlsplit(url.strip())
    scheme = parsed.scheme.lower() if parsed.scheme else "https"
    netloc = parsed.netloc.lower()
    path = re.sub(r"/+$", "", parsed.path or "")
    return urlunsplit((scheme, netloc, path, parsed.query, ""))


def strip_html(text: str | None) -> str:
    if not text:
        return ""

    cleaned = re.sub(r"(?is)<(script|style).*?>.*?</\\1>", " ", text)
    cleaned = re.sub(r"(?s)<[^>]+>", " ", cleaned)
    cleaned = re.sub(r"&nbsp;", " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def parse_datetime(value: str | None) -> datetime | None:
    if not value:
        return None

    text = value.strip()
    if not text:
        return None

    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        try:
            parsed = parsedate_to_datetime(text)
        except (TypeError, ValueError):
            return None

    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def recency_bonus(published_at: datetime | None, retrieved_at: datetime, lookback_days: int) -> float:
    if not published_at:
        return 0.0

    age = max(0.0, (retrieved_at - published_at).total_seconds() / 86400.0)
    window = max(1, lookback_days)
    if age >= window:
        return 0.0

    return round(3.0 * (1.0 - (age / window)), 3)


@dataclass(slots=True)
class NewsContextQuery:
    country_codes: tuple[str, ...] = ()
    country_names: tuple[str, ...] = ()
    keywords: tuple[str, ...] = ()
    max_items: int = 10
    lookback_days: int = 7
    label: str = ""

    def __post_init__(self) -> None:
        self.country_codes = normalize_terms(self.country_codes)
        self.country_names = normalize_terms(self.country_names)
        self.keywords = normalize_terms(self.keywords)
        self.max_items = max(1, int(self.max_items))
        self.lookback_days = max(1, int(self.lookback_days))
        self.label = str(self.label).strip()

    def terms(self) -> tuple[str, ...]:
        return normalize_terms((*self.country_codes, *self.country_names, *self.keywords))

    def query_string(self) -> str:
        return " ".join(self.terms())


@dataclass(slots=True)
class NewsArticleRecord:
    source_name: str
    source_kind: str
    source_url: str
    title: str
    url: str
    summary: str = ""
    content: str = ""
    published_at: datetime | None = None
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    country_codes: list[str] = field(default_factory=list)
    matched_terms: list[str] = field(default_factory=list)
    relevance_score: float = 0.0
    raw: dict[str, Any] = field(default_factory=dict)

    def dedupe_key(self) -> str:
        if self.url:
            return normalize_url(self.url)
        return f"{self.source_kind}:{self.source_name}:{self.title.strip().lower()}"


@dataclass(slots=True)
class NewsContextBundle:
    query: NewsContextQuery
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    articles: list[NewsArticleRecord] = field(default_factory=list)
    sources: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    def top_articles(self, limit: int | None = None) -> list[NewsArticleRecord]:
        limit = limit or self.query.max_items
        return self.articles[:limit]


def score_article(article: NewsArticleRecord, query: NewsContextQuery, retrieved_at: datetime | None = None) -> tuple[float, list[str]]:
    now = retrieved_at or article.retrieved_at or datetime.now(UTC)
    haystack_fields = [article.title, article.summary, article.content, article.source_name]
    haystack = " ".join(haystack_fields).lower()

    matched_terms: list[str] = []
    score = 0.0
    for term in query.terms():
        if not term:
            continue

        if term in article.title.lower():
            score += 4.0
            matched_terms.append(term)
        elif term in article.summary.lower():
            score += 3.0
            matched_terms.append(term)
        elif term in haystack:
            score += 1.5
            matched_terms.append(term)

    score += recency_bonus(article.published_at, now, query.lookback_days)
    if article.source_kind == "newsapi":
        score += 0.5
    elif article.source_kind == "rss":
        score += 0.25

    if article.country_codes:
        score += min(2.0, len(article.country_codes) * 0.5)

    return round(score, 3), list(dict.fromkeys(matched_terms))


def article_matches_query(article: NewsArticleRecord, query: NewsContextQuery) -> bool:
    haystack = " ".join([article.title, article.summary, article.content, article.source_name]).lower()
    return any(term in haystack for term in query.terms())


@dataclass(slots=True)
class SourceRecord:
    source: str
    entity_type: str
    external_id: str
    country_iso_code: str | None = None
    country_name: str | None = None
    metrics: dict[str, Any] = field(default_factory=dict)
    source_url: str | None = None
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    raw: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class IngestionResult:
    source: str
    entity_type: str
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    records: list[SourceRecord] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
