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

VALID_SOURCES = ("world_bank", "news", "conflict", "sipri", "iiss", "opensky", "ais", "firms", "weather", "reliefweb")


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
            logger.info(
                "Enrichment refresh starting",
                extra={"enrichment_source": src, "enrichment_status": "starting"},
            )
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
            logger.info(
                "Enrichment refresh completed",
                extra={
                    "enrichment_source": src,
                    "enrichment_status": "success",
                    "records_count": count,
                },
            )
        except Exception:
            logger.exception(
                "Enrichment refresh failed",
                extra={"enrichment_source": src, "enrichment_status": "failed"},
            )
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
    elif source == "opensky":
        return _refresh_opensky(db)
    elif source == "ais":
        return _refresh_ais(db)
    elif source == "firms":
        return _refresh_firms(db)
    elif source == "weather":
        return _refresh_weather(db)
    elif source == "reliefweb":
        return _refresh_reliefweb(db)
    else:
        raise ValueError(f"Unknown source: {source}")


def _refresh_world_bank() -> int:
    """Fetch World Bank metrics for a default set of major countries."""
    adapter_name = "WorldBankAdapter"
    if not settings.enable_country_metrics_refresh:
        logger.info(
            "World Bank refresh skipped",
            extra={
                "enrichment_source": "world_bank",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "enable_country_metrics_refresh=False",
            },
        )
        return 0

    from app.services.ingestion.world_bank import WorldBankAdapter

    # Default set of major geopolitically relevant countries
    iso_codes = [
        "USA", "CHN", "RUS", "IND", "GBR", "FRA", "DEU", "JPN",
        "KOR", "BRA", "ISR", "IRN", "SAU", "TUR", "PAK", "UKR",
    ]
    logger.info(
        "World Bank adapter fetch starting",
        extra={
            "enrichment_source": "world_bank",
            "enrichment_adapter": adapter_name,
            "country_count": len(iso_codes),
        },
    )
    adapter = WorldBankAdapter()
    try:
        result = adapter.fetch_country_metrics(iso_codes)
        count = len(result.records)
        logger.info(
            "World Bank adapter fetch completed",
            extra={
                "enrichment_source": "world_bank",
                "enrichment_adapter": adapter_name,
                "records_count": count,
            },
        )
        return count
    finally:
        adapter.close()


def _refresh_news() -> int:
    """Fetch recent news context."""
    adapter_name = "NewsContextRetriever"
    if not settings.enable_news_context:
        logger.info(
            "News refresh skipped",
            extra={
                "enrichment_source": "news",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "enable_news_context=False",
            },
        )
        return 0

    from app.services.ingestion.base import NewsContextQuery
    from app.services.ingestion.news import NewsContextRetriever

    retriever = NewsContextRetriever.from_env()
    query = NewsContextQuery(
        keywords=("geopolitics", "conflict", "military", "defense"),
        max_items=settings.news_context_max_items,
        lookback_days=settings.news_context_lookback_days,
    )
    logger.info(
        "News adapter fetch starting",
        extra={
            "enrichment_source": "news",
            "enrichment_adapter": adapter_name,
            "max_items": settings.news_context_max_items,
        },
    )
    bundle = retriever.collect(query)
    count = len(bundle.articles)
    logger.info(
        "News adapter fetch completed",
        extra={
            "enrichment_source": "news",
            "enrichment_adapter": adapter_name,
            "records_count": count,
        },
    )
    return count


def _refresh_sipri(db: Session | None) -> int:
    """Fetch and persist SIPRI arms transfer seed data."""
    adapter_name = "SIPRIAdapter"
    if not settings.enable_sipri_refresh:
        logger.info(
            "SIPRI refresh skipped",
            extra={
                "enrichment_source": "sipri",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "enable_sipri_refresh=False",
            },
        )
        return 0

    if db is None:
        logger.warning(
            "SIPRI refresh requires a database session",
            extra={
                "enrichment_source": "sipri",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "missing_db_session",
            },
        )
        return 0

    from app.services.ingestion.sipri import fetch_sipri_transfers, persist_sipri_transfers

    logger.info(
        "SIPRI adapter fetch starting",
        extra={"enrichment_source": "sipri", "enrichment_adapter": adapter_name},
    )
    records = fetch_sipri_transfers()
    count = persist_sipri_transfers(db, records)
    logger.info(
        "SIPRI adapter fetch completed",
        extra={
            "enrichment_source": "sipri",
            "enrichment_adapter": adapter_name,
            "records_count": count,
        },
    )
    return count


def _refresh_iiss(db: Session | None) -> int:
    """Fetch and persist IISS force structure seed data."""
    adapter_name = "IISSAdapter"
    if not settings.enable_iiss_refresh:
        logger.info(
            "IISS refresh skipped",
            extra={
                "enrichment_source": "iiss",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "enable_iiss_refresh=False",
            },
        )
        return 0

    if db is None:
        logger.warning(
            "IISS refresh requires a database session",
            extra={
                "enrichment_source": "iiss",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "missing_db_session",
            },
        )
        return 0

    from app.services.ingestion.iiss import fetch_iiss_force_data, persist_iiss_records

    logger.info(
        "IISS adapter fetch starting",
        extra={"enrichment_source": "iiss", "enrichment_adapter": adapter_name},
    )
    records = fetch_iiss_force_data()
    count = persist_iiss_records(db, records)
    logger.info(
        "IISS adapter fetch completed",
        extra={
            "enrichment_source": "iiss",
            "enrichment_adapter": adapter_name,
            "records_count": count,
        },
    )
    return count


def _refresh_conflict() -> int:
    """Fetch recent conflict event data."""
    adapter_name = "ConflictEventAdapter"
    if not settings.enable_conflict_context:
        logger.info(
            "Conflict refresh skipped",
            extra={
                "enrichment_source": "conflict",
                "enrichment_adapter": adapter_name,
                "enrichment_status": "skipped",
                "skip_reason": "enable_conflict_context=False",
            },
        )
        return 0

    from app.services.ingestion.conflict_events import ConflictEventAdapter

    source_type = settings.conflict_context_source.lower()
    logger.info(
        "Conflict adapter fetch starting",
        extra={
            "enrichment_source": "conflict",
            "enrichment_adapter": adapter_name,
            "conflict_source": source_type,
        },
    )
    adapter = ConflictEventAdapter(
        acled_url=settings.acled_base_url,
        gdelt_url=settings.gdelt_base_url,
    )
    try:
        if source_type == "acled":
            events = adapter.fetch_acled()
        else:
            events = adapter.fetch_gdelt()
        count = len(events)
        logger.info(
            "Conflict adapter fetch completed",
            extra={
                "enrichment_source": "conflict",
                "enrichment_adapter": adapter_name,
                "records_count": count,
                "conflict_source": source_type,
            },
        )
        return count
    finally:
        adapter.close()

import asyncio  # noqa: E402
from app.models.intelligence import OSINTEvent  # noqa: E402

def _persist_osint(db: Session, result, source: str) -> int:
    count = 0
    if not db:
        return 0
    for r in result.records:
        event = OSINTEvent(
            event_id_external=r.external_id,
            event_date=datetime.now(UTC).date(),
            event_type=r.entity_type,
            source_dataset=source,
            country=r.country_iso_code,
            location_name=r.metrics.get("location_name"),
            latitude=r.metrics.get("latitude") or r.metrics.get("lat"),
            longitude=r.metrics.get("longitude") or r.metrics.get("lon"),
            raw_data=r.raw
        )
        db.add(event)
        count += 1
    return count

def _refresh_opensky(db: Session | None) -> int:
    if not settings.enable_opensky_refresh:
        return 0
    from app.services.ingestion.opensky import fetch_opensky_flights
    res = asyncio.run(fetch_opensky_flights())
    return _persist_osint(db, res, "opensky") if db else len(res.records)

def _refresh_ais(db: Session | None) -> int:
    if not settings.enable_ais_refresh:
        return 0
    from app.services.ingestion.ais_tracking import fetch_ais_tracking
    res = asyncio.run(fetch_ais_tracking())
    return _persist_osint(db, res, "aishub") if db else len(res.records)

def _refresh_firms(db: Session | None) -> int:
    if not settings.enable_firms_refresh:
        return 0
    from app.services.ingestion.firms_thermal import fetch_firms_thermal
    res = asyncio.run(fetch_firms_thermal())
    return _persist_osint(db, res, "firms") if db else len(res.records)

def _refresh_weather(db: Session | None) -> int:
    if not settings.enable_weather_refresh:
        return 0
    from app.services.ingestion.weather import fetch_weather_impacts
    res = asyncio.run(fetch_weather_impacts())
    return _persist_osint(db, res, "openmeteo") if db else len(res.records)

def _refresh_reliefweb(db: Session | None) -> int:
    if not settings.enable_reliefweb_refresh:
        return 0
    from app.services.ingestion.reliefweb import fetch_reliefweb_reports
    res = asyncio.run(fetch_reliefweb_reports())
    return _persist_osint(db, res, "reliefweb") if db else len(res.records)

