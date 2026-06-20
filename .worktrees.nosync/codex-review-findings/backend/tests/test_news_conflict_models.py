"""Tests for NewsArticle and ConflictEvent models and persistence helpers."""

import uuid
from datetime import UTC, date, datetime

from app.models.conflict_event import ConflictEvent
from app.models.news import NewsArticle
from app.services.ingestion.base import NewsArticleRecord, NewsContextBundle, NewsContextQuery
from app.services.ingestion.conflict_events import (
    ConflictEventRecord,
    persist_conflict_events,
)
from app.services.ingestion.news import persist_news_articles


class TestNewsArticleModel:
    def test_create_news_article(self, db):
        article = NewsArticle(
            title="India deploys naval fleet to Indian Ocean",
            source="reuters",
            url="https://reuters.com/article/123",
            published_at=datetime(2026, 3, 20, 12, 0, 0, tzinfo=UTC),
            content_summary="India has deployed a naval fleet...",
            relevance_countries=["IND", "CHN"],
            relevance_score=0.85,
            tags=["military", "naval"],
            ingestion_source="newsapi",
        )
        db.add(article)
        db.flush()

        assert article.id is not None
        assert isinstance(article.id, uuid.UUID)

        fetched = db.query(NewsArticle).filter_by(id=article.id).first()
        assert fetched is not None
        assert fetched.title == "India deploys naval fleet to Indian Ocean"
        assert fetched.source == "reuters"
        assert fetched.relevance_countries == ["IND", "CHN"]
        assert fetched.relevance_score == 0.85
        assert fetched.tags == ["military", "naval"]
        assert fetched.ingestion_source == "newsapi"

    def test_create_news_article_minimal(self, db):
        article = NewsArticle(title="Minimal article")
        db.add(article)
        db.flush()

        fetched = db.query(NewsArticle).filter_by(id=article.id).first()
        assert fetched is not None
        assert fetched.title == "Minimal article"
        assert fetched.source is None
        assert fetched.url is None

    def test_multiple_news_articles(self, db):
        for i in range(5):
            db.add(NewsArticle(title=f"Article {i}", source=f"source_{i}"))
        db.flush()

        count = db.query(NewsArticle).count()
        assert count >= 5


class TestConflictEventModel:
    def test_create_conflict_event(self, db):
        event = ConflictEvent(
            event_id_external="ACLED-12345",
            event_date=date(2026, 3, 15),
            event_type="battle",
            actor1="Military Forces of India",
            actor2="Unknown Armed Group",
            country="IND",
            location_name="Kashmir",
            latitude=34.0837,
            longitude=74.7973,
            fatalities=3,
            description="Armed clash in Kashmir region",
            source_dataset="acled",
            source_url="https://acled.example.com/12345",
            raw_data={"event_id": "12345", "notes": "original data"},
        )
        db.add(event)
        db.flush()

        assert event.id is not None
        assert isinstance(event.id, uuid.UUID)

        fetched = db.query(ConflictEvent).filter_by(id=event.id).first()
        assert fetched is not None
        assert fetched.event_id_external == "ACLED-12345"
        assert fetched.event_date == date(2026, 3, 15)
        assert fetched.event_type == "battle"
        assert fetched.actor1 == "Military Forces of India"
        assert fetched.country == "IND"
        assert fetched.fatalities == 3
        assert fetched.raw_data == {"event_id": "12345", "notes": "original data"}

    def test_create_conflict_event_minimal(self, db):
        event = ConflictEvent(
            event_date=date(2026, 1, 1),
        )
        db.add(event)
        db.flush()

        fetched = db.query(ConflictEvent).filter_by(id=event.id).first()
        assert fetched is not None
        assert fetched.event_date == date(2026, 1, 1)
        assert fetched.actor1 is None
        assert fetched.actor2 is None

    def test_multiple_conflict_events(self, db):
        for i in range(5):
            db.add(
                ConflictEvent(
                    event_date=date(2026, 3, i + 1),
                    event_type="protest",
                    country="IND",
                )
            )
        db.flush()

        count = db.query(ConflictEvent).filter_by(country="IND").count()
        assert count >= 5


class TestPersistNewsArticles:
    def test_persist_news_articles(self, db):
        query = NewsContextQuery(
            country_codes=("IND",),
            keywords=("military",),
        )
        articles = [
            NewsArticleRecord(
                source_name="reuters",
                source_kind="newsapi",
                source_url="https://newsapi.org/v2/everything",
                title="India military exercise",
                url="https://reuters.com/article/1",
                summary="India conducts military exercise near border",
                published_at=datetime(2026, 3, 20, 10, 0, 0, tzinfo=UTC),
                country_codes=["IND"],
                matched_terms=["military", "ind"],
                relevance_score=8.5,
            ),
            NewsArticleRecord(
                source_name="bbc",
                source_kind="rss",
                source_url="https://feeds.bbc.co.uk/rss",
                title="China responds to border tension",
                url="https://bbc.co.uk/article/2",
                summary="China issues statement on border tensions",
                published_at=datetime(2026, 3, 19, 8, 0, 0, tzinfo=UTC),
                country_codes=["CHN"],
                matched_terms=["military"],
                relevance_score=6.0,
            ),
        ]
        bundle = NewsContextBundle(
            query=query,
            articles=articles,
        )

        inserted = persist_news_articles(db, bundle)
        assert inserted == 2

        rows = db.query(NewsArticle).all()
        assert len(rows) >= 2
        titles = {r.title for r in rows}
        assert "India military exercise" in titles
        assert "China responds to border tension" in titles

    def test_persist_empty_bundle(self, db):
        query = NewsContextQuery(country_codes=("IND",))
        bundle = NewsContextBundle(query=query, articles=[])
        inserted = persist_news_articles(db, bundle)
        assert inserted == 0


class TestPersistConflictEvents:
    def test_persist_conflict_events(self, db):
        records = [
            ConflictEventRecord(
                source="acled",
                external_id="EVT-001",
                event_date=date(2026, 3, 15),
                country_codes=("IND",),
                region="South Asia",
                event_type="battle",
                subtype="armed clash",
                title="Border skirmish",
                description="Armed forces clashed near the border",
                severity="high",
                source_url="https://acled.example.com/1",
                actors=("Military Forces of India", "Rebel Group X"),
                locations=({"lat": 34.08, "lng": 74.79, "label": "Kashmir"},),
                raw={"event_id": "EVT-001"},
            ),
            ConflictEventRecord(
                source="gdelt",
                external_id="GDELT-999",
                event_date=date(2026, 3, 16),
                country_codes=("CHN", "IND"),
                region="East Asia",
                event_type="diplomatic",
                subtype=None,
                title="Diplomatic talks",
                description="Two sides met for diplomatic talks",
                severity="low",
                source_url=None,
                actors=("China",),
                locations=(),
                raw={"url": "https://example.com/news"},
            ),
        ]

        inserted = persist_conflict_events(db, records)
        assert inserted == 2

        rows = db.query(ConflictEvent).all()
        assert len(rows) >= 2

        acled_row = db.query(ConflictEvent).filter_by(event_id_external="EVT-001").first()
        assert acled_row is not None
        assert acled_row.actor1 == "Military Forces of India"
        assert acled_row.actor2 == "Rebel Group X"
        assert acled_row.country == "IND"
        assert acled_row.latitude == 34.08
        assert acled_row.source_dataset == "acled"

        gdelt_row = db.query(ConflictEvent).filter_by(event_id_external="GDELT-999").first()
        assert gdelt_row is not None
        assert gdelt_row.actor1 == "China"
        assert gdelt_row.actor2 is None
        assert gdelt_row.country == "CHN"

    def test_persist_empty_events(self, db):
        inserted = persist_conflict_events(db, [])
        assert inserted == 0
