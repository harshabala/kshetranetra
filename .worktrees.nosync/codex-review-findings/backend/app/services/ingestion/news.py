from __future__ import annotations

from collections.abc import Callable, Sequence
from datetime import UTC, datetime
from os import getenv
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.services.ingestion.base import (
    NewsArticleRecord,
    NewsContextBundle,
    NewsContextQuery,
    article_matches_query,
    normalize_url,
    score_article,
)
from app.services.ingestion.rss import fetch_rss_feed

JsonFetcher = Callable[[str, dict[str, str], dict[str, str]], dict[str, Any]]
TextFetcher = Callable[[str], str]


class NewsContextRetriever:
    def __init__(
        self,
        rss_feeds: Sequence[str] | None = None,
        newsapi_key: str | None = None,
        newsapi_base_url: str | None = None,
        fetch_text: TextFetcher | None = None,
        fetch_json: JsonFetcher | None = None,
    ):
        self.rss_feeds = _normalize_feed_urls(rss_feeds)
        self.newsapi_key = (newsapi_key or "").strip() or None
        self.newsapi_base_url = (newsapi_base_url or "https://newsapi.org/v2").rstrip("/")
        self.fetch_text = fetch_text or self._default_fetch_text
        self.fetch_json = fetch_json or self._default_fetch_json

    @classmethod
    def from_env(cls) -> "NewsContextRetriever":
        rss_feeds = _split_env_values(
            getenv("NEWS_RSS_FEEDS")
            or getenv("NEWS_RSS_FEED_URLS")
            or getenv("NEWS_RSS_FEED")
        )
        return cls(
            rss_feeds=rss_feeds,
            newsapi_key=getenv("NEWSAPI_KEY") or getenv("NEWS_API_KEY"),
            newsapi_base_url=getenv("NEWSAPI_BASE_URL"),
        )

    def collect(self, query: NewsContextQuery) -> NewsContextBundle:
        articles: list[NewsArticleRecord] = []
        errors: list[str] = []
        sources: list[str] = []

        for feed_url in self.rss_feeds:
            try:
                feed_articles = fetch_rss_feed(feed_url, fetch_text=self.fetch_text)
                sources.append(feed_url)
                articles.extend(self._filter_articles(feed_articles, query))
            except Exception as exc:
                errors.append(f"rss:{feed_url}:{exc}")

        if self.newsapi_key:
            try:
                api_articles = self._fetch_newsapi(query)
                sources.append("newsapi")
                articles.extend(api_articles)
            except Exception as exc:
                errors.append(f"newsapi:{exc}")

        deduped = self._dedupe_and_rank(articles, query)
        return NewsContextBundle(
            query=query,
            retrieved_at=datetime.now(UTC),
            articles=deduped[: query.max_items],
            sources=sources,
            errors=errors,
        )

    def _filter_articles(self, articles: Sequence[NewsArticleRecord], query: NewsContextQuery) -> list[NewsArticleRecord]:
        filtered: list[NewsArticleRecord] = []
        for article in articles:
            if article_matches_query(article, query):
                filtered.append(article)
        return filtered

    def _fetch_newsapi(self, query: NewsContextQuery) -> list[NewsArticleRecord]:
        url = f"{self.newsapi_base_url}/everything"
        params = {
            "q": query.query_string() or "geopolitics",
            "pageSize": str(query.max_items),
            "sortBy": "publishedAt",
            "language": "en",
            "apiKey": self.newsapi_key or "",
        }
        payload = self.fetch_json(url, params, {})
        items = payload.get("articles", [])
        articles: list[NewsArticleRecord] = []

        for item in items:
            if not isinstance(item, dict):
                continue

            source = item.get("source")
            source_name = "newsapi"
            if isinstance(source, dict):
                source_name = str(source.get("name") or source_name)

            article = NewsArticleRecord(
                source_name=source_name,
                source_kind="newsapi",
                source_url=url,
                title=str(item.get("title") or "Untitled article"),
                url=str(item.get("url") or ""),
                summary=str(item.get("description") or ""),
                content=str(item.get("content") or ""),
                published_at=_parse_newsapi_date(item.get("publishedAt")),
                raw=item,
            )
            if article_matches_query(article, query):
                articles.append(article)

        return articles

    def _dedupe_and_rank(self, articles: Sequence[NewsArticleRecord], query: NewsContextQuery) -> list[NewsArticleRecord]:
        seen: set[str] = set()
        ranked: list[NewsArticleRecord] = []

        for article in articles:
            key = article.dedupe_key()
            if key in seen:
                continue
            seen.add(key)
            article.relevance_score, article.matched_terms = score_article(article, query)
            if not article.country_codes:
                article.country_codes = list(query.country_codes)
            ranked.append(article)

        ranked.sort(
            key=lambda item: (
                -item.relevance_score,
                item.published_at or datetime.min.replace(tzinfo=UTC),
                item.title.lower(),
            )
        )
        return ranked

    @staticmethod
    def _default_fetch_text(url: str) -> str:
        response = httpx.get(url, follow_redirects=True, timeout=15.0)
        response.raise_for_status()
        return response.text

    @staticmethod
    def _default_fetch_json(url: str, params: dict[str, str], headers: dict[str, str]) -> dict[str, Any]:
        response = httpx.get(url, params=params, headers=headers, follow_redirects=True, timeout=15.0)
        response.raise_for_status()
        return response.json()


def _split_env_values(raw: str | None) -> tuple[str, ...]:
    if not raw:
        return ()
    return tuple(item.strip() for item in raw.split(",") if item.strip())


def _normalize_feed_urls(values: Sequence[str] | None) -> tuple[str, ...]:
    seen: set[str] = set()
    urls: list[str] = []
    for value in values or []:
        cleaned = str(value).strip()
        if not cleaned:
            continue
        key = normalize_url(cleaned)
        if key in seen:
            continue
        seen.add(key)
        urls.append(cleaned)
    return tuple(urls)


def persist_news_articles(db: Session, bundle: NewsContextBundle) -> int:
    """Bulk-insert fetched news articles into the news_articles table.

    Returns the number of rows inserted.
    """
    from app.models.news import NewsArticle

    rows: list[NewsArticle] = []
    for article in bundle.articles:
        rows.append(
            NewsArticle(
                title=article.title[:500],
                source=article.source_name[:200] if article.source_name else None,
                url=article.url or None,
                published_at=article.published_at,
                content_summary=article.summary or article.content or None,
                relevance_countries=list(article.country_codes) if article.country_codes else [],
                relevance_score=article.relevance_score,
                tags=list(article.matched_terms) if article.matched_terms else [],
                fetched_at=article.retrieved_at or bundle.retrieved_at,
                ingestion_source=article.source_kind,
            )
        )
    if rows:
        db.add_all(rows)
        db.flush()
    return len(rows)


def _parse_newsapi_date(value: Any) -> datetime | None:
    if not value:
        return None
    text = str(value)
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)
