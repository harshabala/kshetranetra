from datetime import UTC, datetime, timedelta

from app.services.ingestion.base import NewsArticleRecord, NewsContextQuery
from app.services.ingestion.news import NewsContextRetriever
from app.services.ingestion.rss import parse_rss_feed


RSS_FIXTURE = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Global Security Feed</title>
    <item>
      <title>India and China reinforce border positions</title>
      <link>https://example.com/india-china-border</link>
      <description><![CDATA[Both countries moved additional armor into the sector.]]></description>
      <pubDate>Mon, 22 Mar 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Naval drill in the South China Sea</title>
      <link>https://example.com/naval-drill</link>
      <description><![CDATA[Regional navies expanded patrol coverage.]]></description>
      <pubDate>Mon, 22 Mar 2026 12:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>
"""


ATOM_FIXTURE = """<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Defense Brief</title>
  <entry>
    <title>Satellite imagery shows supply buildup</title>
    <link href="https://example.com/supply-buildup"/>
    <summary>Truck convoys were observed near the border.</summary>
    <published>2026-03-22T09:30:00Z</published>
  </entry>
</feed>
"""


def test_parse_rss_feed_extracts_rss_items():
    articles = parse_rss_feed(RSS_FIXTURE, "https://feeds.example.com/security.xml")

    assert len(articles) == 2
    assert articles[0].source_name == "Global Security Feed"
    assert articles[0].title == "India and China reinforce border positions"
    assert articles[0].url == "https://example.com/india-china-border"
    assert articles[0].summary.startswith("Both countries moved")
    assert articles[0].published_at is not None


def test_parse_rss_feed_extracts_atom_entries():
    articles = parse_rss_feed(ATOM_FIXTURE, "https://feeds.example.com/atom.xml")

    assert len(articles) == 1
    assert articles[0].source_name == "Defense Brief"
    assert articles[0].title == "Satellite imagery shows supply buildup"
    assert articles[0].url == "https://example.com/supply-buildup"
    assert articles[0].published_at is not None


def test_news_context_retriever_merges_rss_and_newsapi_results():
    def fetch_text(url: str) -> str:
        assert url == "https://Feeds.Example.com/security.xml"
        return RSS_FIXTURE

    def fetch_json(url: str, params: dict[str, str], headers: dict[str, str]) -> dict:
        assert url.endswith("/everything")
        assert params["apiKey"] == "test-key"
        assert "india" in params["q"]
        return {
            "articles": [
                {
                    "source": {"name": "AP"},
                    "title": "India deploys more forces near the border",
                    "url": "https://example.com/ap-india",
                    "description": "The army moved additional units to the sector.",
                    "content": "The army moved additional units to the sector.",
                    "publishedAt": "2026-03-22T11:00:00Z",
                }
            ]
        }

    retriever = NewsContextRetriever(
        rss_feeds=["https://Feeds.Example.com/security.xml"],
        newsapi_key="test-key",
        newsapi_base_url="https://newsapi.example.com/v2",
        fetch_text=fetch_text,
        fetch_json=fetch_json,
    )
    query = NewsContextQuery(country_codes=("IND",), country_names=("India",), keywords=("border",), max_items=10)

    bundle = retriever.collect(query)

    assert bundle.errors == []
    assert bundle.sources == ["https://Feeds.Example.com/security.xml", "newsapi"]
    assert len(bundle.articles) == 2
    assert bundle.articles[0].relevance_score >= bundle.articles[1].relevance_score
    assert bundle.articles[0].matched_terms


def test_news_context_retriever_from_env_preserves_feed_urls(monkeypatch):
    monkeypatch.setenv(
        "NEWS_RSS_FEEDS",
        "https://Feeds.Example.com/security.xml, https://feeds.example.com/secondary.xml",
    )
    monkeypatch.setenv("NEWSAPI_KEY", "test-key")
    monkeypatch.setenv("NEWSAPI_BASE_URL", "https://newsapi.example.com/v2")

    retriever = NewsContextRetriever.from_env()

    assert retriever.rss_feeds == (
        "https://Feeds.Example.com/security.xml",
        "https://feeds.example.com/secondary.xml",
    )
    assert retriever.newsapi_key == "test-key"
    assert retriever.newsapi_base_url == "https://newsapi.example.com/v2"


def test_news_context_retriever_returns_empty_bundle_without_sources():
    retriever = NewsContextRetriever(rss_feeds=(), newsapi_key=None)
    query = NewsContextQuery(country_codes=("USA",), country_names=("United States",), keywords=("naval",))

    bundle = retriever.collect(query)

    assert bundle.articles == []
    assert bundle.sources == []
    assert bundle.errors == []


def test_news_context_retriever_scoring_prefers_recent_matches():
    retriever = NewsContextRetriever(
        rss_feeds=(),
        newsapi_key=None,
    )
    query = NewsContextQuery(country_codes=("IND",), country_names=("India",), keywords=("border",), lookback_days=7)
    older = datetime.now(UTC) - timedelta(days=6)
    newer = datetime.now(UTC) - timedelta(days=1)

    first = retriever._dedupe_and_rank(
        [
            NewsArticleRecord(
                source_name="RSS",
                source_kind="rss",
                source_url="https://example.com/feed",
                title="India border update",
                url="https://example.com/1",
                summary="The border is tense.",
                content="",
                published_at=older,
            ),
            NewsArticleRecord(
                source_name="RSS",
                source_kind="rss",
                source_url="https://example.com/feed",
                title="India border update",
                url="https://example.com/2",
                summary="The border is tense.",
                content="",
                published_at=newer,
            ),
        ],
        query,
    )

    assert len(first) == 2
    assert first[0].published_at == newer
