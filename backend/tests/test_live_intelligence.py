from datetime import UTC, datetime, timedelta
from unittest.mock import AsyncMock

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
    assert report.events[0]["license_basis"] == "publisher_terms"
    assert report.staleness_days == 0

    repeated = refresh_dyad_intelligence(db, "IND-CHN")
    assert repeated.status == "refreshed"
    assert db.query(IntelReport).filter_by(dyad="IND-CHN").count() == 1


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


def test_freshness_marks_old_report_stale_without_writing_on_read(db):
    from app.services.research_agent import intel_freshness
    db.add(IntelReport(dyad="IND-CHN", report_date=(datetime.now(UTC) - timedelta(days=61)).date(), headline="old", body_md="old", events=[]))
    db.commit()
    report = db.query(IntelReport).filter_by(dyad="IND-CHN").one()
    original_staleness = report.staleness_days
    original_checked_at = report.freshness_checked_at
    freshness = intel_freshness(db, "IND-CHN")
    assert freshness.label == "STALE"
    assert freshness.staleness_days >= 60
    db.expire_all()
    persisted = db.query(IntelReport).filter_by(dyad="IND-CHN").one()
    assert persisted.staleness_days == original_staleness
    assert persisted.freshness_checked_at == original_checked_at


def test_refresh_rejects_uncitable_or_unlicensed_source_urls(db, monkeypatch):
    from app.services.research_agent import refresh_dyad_intelligence
    from app.services.ingestion.base import NewsArticleRecord, NewsContextBundle

    article = NewsArticleRecord(
        source_name="Unsafe feed", source_kind="rss", source_url="http://example.test/feed",
        title="Unverified report", url="http://example.test/story", summary="", content="", raw={},
    )
    monkeypatch.setattr(
        "app.services.research_agent._collect_news",
        lambda _dyad: NewsContextBundle(query=None, retrieved_at=datetime.now(UTC), articles=[article], sources=["rss"], errors=[]),
    )

    result = refresh_dyad_intelligence(db, "IND-CHN")

    assert result.status == "skipped_no_citable_sources"
    assert db.query(IntelReport).count() == 0


def test_public_freshness_never_exposes_report_content_and_admin_report_is_protected(client_db, db, auth_headers, admin_headers):
    report = IntelReport(
        dyad="IND-CHN", report_date=datetime.now(UTC).date(), headline="private", body_md="private body",
        events=[{"source_url": "https://example.test/story"}],
    )
    db.add(report)
    db.commit()

    public = client_db.get("/api/intel/freshness?dyad=IND-CHN", headers=auth_headers)
    forbidden = client_db.get("/api/intel/reports?dyad=IND-CHN", headers=auth_headers)
    admin = client_db.get("/api/intel/reports?dyad=IND-CHN", headers=admin_headers)

    assert public.status_code == 200
    assert public.json()["label"] == "FRESH"
    assert "headline" not in public.json()
    assert "events" not in public.json()
    assert forbidden.status_code == 403
    assert admin.status_code == 200
    assert admin.json()["reports"][0]["headline"] == "private"


def test_intelligence_refresh_rejects_invalid_dyad_before_collecting(client_db, admin_headers, monkeypatch):
    collect = monkeypatch.setattr("app.services.research_agent._collect_news", lambda _dyad: (_ for _ in ()).throw(AssertionError("must not collect")))
    response = client_db.post("/api/intel/refresh?dyad=INVALID", headers=admin_headers)
    assert response.status_code == 422


def test_scheduled_cycle_isolates_invalid_dyads_and_does_not_require_provider_keys(monkeypatch):
    import app.main as main

    refreshed: list[str] = []
    monkeypatch.setattr(main.app_settings, "intelligence_refresh_dyads", "IND-CHN,INVALID,USA-RUS")
    monkeypatch.setattr(main, "SessionLocal", lambda: object())
    def refresh_without_provider_key(_db, dyad):
        if dyad == "INVALID":
            raise ValueError("invalid dyad")
        refreshed.append(dyad)

    monkeypatch.setattr(main, "refresh_dyad_intelligence", refresh_without_provider_key)
    monkeypatch.setattr(main, "_close_refresh_session", lambda _db: None)

    main._run_intelligence_refresh_cycle()

    assert refreshed == ["IND-CHN", "USA-RUS"]


async def test_scheduled_cycle_dispatches_blocking_refresh_to_a_worker_thread(monkeypatch):
    import app.main as main

    dispatch = AsyncMock()
    monkeypatch.setattr(main.asyncio, "to_thread", dispatch)

    await main._dispatch_intelligence_refresh_cycle()

    dispatch.assert_awaited_once_with(main._run_intelligence_refresh_cycle)
