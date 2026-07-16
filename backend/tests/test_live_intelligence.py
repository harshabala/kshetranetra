from datetime import UTC, datetime, timedelta

from app.models.knowledge import IntelReport


def test_refresh_creates_a_cited_report_from_available_ingestion(db, monkeypatch):
    from app.services.research_agent import refresh_dyad_intelligence
    from app.services.ingestion.base import NewsArticleRecord, NewsContextBundle

    article = NewsArticleRecord(
        source_name="Example Monitor", source_kind="rss", source_url="https://example.test/feed",
        title="India and China resume border talks", url="https://example.test/story",
        summary="Officials met to discuss border stability.", content="", published_at=datetime.now(UTC), raw={},
    )
    monkeypatch.setattr(
        "app.services.research_agent._collect_news",
        lambda _dyad: NewsContextBundle(query=None, retrieved_at=datetime.now(UTC), articles=[article], sources=["rss"], errors=[]),
    )

    result = refresh_dyad_intelligence(db, "IND-CHN")

    assert result.status == "refreshed"
    report = db.query(IntelReport).filter_by(dyad="IND-CHN").one()
    assert report.events[0]["source_url"] == "https://example.test/story"
    assert report.staleness_days == 0


def test_refresh_without_configured_sources_degrades_without_report(db, monkeypatch):
    from app.services.research_agent import refresh_dyad_intelligence
    from app.services.ingestion.base import NewsContextBundle

    monkeypatch.setattr(
        "app.services.research_agent._collect_news",
        lambda _dyad: NewsContextBundle(query=None, retrieved_at=datetime.now(UTC), articles=[], sources=[], errors=[]),
    )
    result = refresh_dyad_intelligence(db, "IND-CHN")
    assert result.status == "skipped_no_sources"
    assert db.query(IntelReport).count() == 0


def test_freshness_marks_old_report_stale(db):
    from app.services.research_agent import intel_freshness
    db.add(IntelReport(dyad="IND-CHN", report_date=(datetime.now(UTC) - timedelta(days=61)).date(), headline="old", body_md="old", events=[]))
    db.commit()
    freshness = intel_freshness(db, "IND-CHN")
    assert freshness.label == "STALE"
    assert freshness.staleness_days >= 60
