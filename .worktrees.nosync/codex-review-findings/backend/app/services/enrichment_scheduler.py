"""Enrichment refresh orchestrator.

Coordinates calling ingestion adapters (World Bank, news, conflict) and
recording results in the data_ingestion_log table.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.config import settings
from app.services.ingestion.logging import record_pull

logger = logging.getLogger(__name__)

VALID_SOURCES = ("world_bank", "news", "conflict", "sipri", "iiss")


def run_refresh(source: str | None = None, db: Session | None = None) -> dict[str, str]:
    """Run enrichment refresh for one or all sources.

    Args:
        source: Optional source name to refresh. If None, refreshes all.
        db: SQLAlchemy session (required for logging results).

    Returns:
        Summary dict with source names and their statuses.
    """
    if source and source not in VALID_SOURCES:
        raise ValueError(f"Unknown source: {source!r}. Valid: {VALID_SOURCES}")

    sources = [source] if source else list(VALID_SOURCES)
    results: dict[str, str] = {}

    for src in sources:
        try:
            logger.info("Enrichment refresh starting: %s", src)
            count = _refresh_source(src, db)
            results[src] = "success"
            if db:
                record_pull(
                    db,
                    source=src,
                    entity_type="refresh",
                    records_updated=count,
                    status="success",
                )
                db.commit()
            logger.info("Enrichment refresh completed: %s (%d records)", src, count)
        except Exception:
            logger.exception("Enrichment refresh failed: %s", src)
            results[src] = "failed"
            if db:
                try:
                    record_pull(
                        db,
                        source=src,
                        entity_type="refresh",
                        records_updated=0,
                        status="failed",
                    )
                    db.commit()
                except Exception:
                    logger.exception("Failed to record ingestion failure for %s", src)
                    db.rollback()

    return results


def _refresh_source(source: str, db: Session | None) -> int:
    """Call the appropriate adapter and return number of records processed."""
    if source == "world_bank":
        return _refresh_world_bank()
    elif source == "news":
        return _refresh_news()
    elif source == "conflict":
        return _refresh_conflict()
    elif source == "sipri":
        return _refresh_sipri(db)
    elif source == "iiss":
        return _refresh_iiss(db)
    else:
        raise ValueError(f"Unknown source: {source}")


def _refresh_world_bank() -> int:
    """Fetch World Bank metrics for a default set of major countries."""
    if not settings.enable_country_metrics_refresh:
        logger.info("World Bank refresh skipped (enable_country_metrics_refresh=False)")
        return 0

    from app.services.ingestion.world_bank import WorldBankAdapter

    # Default set of major geopolitically relevant countries
    iso_codes = [
        "USA", "CHN", "RUS", "IND", "GBR", "FRA", "DEU", "JPN",
        "KOR", "BRA", "ISR", "IRN", "SAU", "TUR", "PAK", "UKR",
    ]
    adapter = WorldBankAdapter()
    try:
        result = adapter.fetch_country_metrics(iso_codes)
        return len(result.records)
    finally:
        adapter.close()


def _refresh_news() -> int:
    """Fetch recent news context."""
    if not settings.enable_news_context:
        logger.info("News refresh skipped (enable_news_context=False)")
        return 0

    from app.services.ingestion.base import NewsContextQuery
    from app.services.ingestion.news import NewsContextRetriever

    retriever = NewsContextRetriever.from_env()
    query = NewsContextQuery(
        keywords=("geopolitics", "conflict", "military", "defense"),
        max_items=settings.news_context_max_items,
        lookback_days=settings.news_context_lookback_days,
    )
    bundle = retriever.collect(query)
    return len(bundle.articles)


def _refresh_sipri(db: Session | None) -> int:
    """Fetch and persist SIPRI arms transfer seed data."""
    if not settings.enable_sipri_refresh:
        logger.info("SIPRI refresh skipped (enable_sipri_refresh=False)")
        return 0

    if db is None:
        logger.warning("SIPRI refresh requires a database session")
        return 0

    from app.services.ingestion.sipri import fetch_sipri_transfers, persist_sipri_transfers

    records = fetch_sipri_transfers()
    return persist_sipri_transfers(db, records)


def _refresh_iiss(db: Session | None) -> int:
    """Fetch and persist IISS force structure seed data."""
    if not settings.enable_iiss_refresh:
        logger.info("IISS refresh skipped (enable_iiss_refresh=False)")
        return 0

    if db is None:
        logger.warning("IISS refresh requires a database session")
        return 0

    from app.services.ingestion.iiss import fetch_iiss_force_data, persist_iiss_records

    records = fetch_iiss_force_data()
    return persist_iiss_records(db, records)


def _refresh_conflict() -> int:
    """Fetch recent conflict event data."""
    if not settings.enable_conflict_context:
        logger.info("Conflict refresh skipped (enable_conflict_context=False)")
        return 0

    from app.services.ingestion.conflict_events import ConflictEventAdapter

    adapter = ConflictEventAdapter(
        acled_url=settings.acled_base_url,
        gdelt_url=settings.gdelt_base_url,
    )
    try:
        source_type = settings.conflict_context_source.lower()
        if source_type == "acled":
            events = adapter.fetch_acled()
        else:
            events = adapter.fetch_gdelt()
        return len(events)
    finally:
        adapter.close()
