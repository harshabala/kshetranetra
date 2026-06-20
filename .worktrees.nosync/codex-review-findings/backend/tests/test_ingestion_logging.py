from datetime import UTC, datetime, timedelta

from app.services.ingestion.logging import IngestionLogService


def test_ingestion_log_service_records_and_reads_latest_log(db):
    service = IngestionLogService(db)
    first = service.record(
        "world_bank",
        "country_metrics",
        records_updated=2,
        status="partial",
        pulled_at=datetime.now(UTC) - timedelta(hours=4),
    )
    second = service.record(
        "world_bank",
        "country_metrics",
        records_updated=3,
        status="success",
    )
    db.commit()

    latest = service.latest_log("world_bank", "country_metrics")

    assert latest is not None
    assert latest.id == second.id
    assert latest.records_updated == 3
    assert latest.status == "success"
    assert latest.id != first.id


def test_ingestion_log_service_staleness_respects_age_and_status(db):
    service = IngestionLogService(db)

    assert service.is_stale("world_bank", "country_metrics", 24) is True

    service.record(
        "world_bank",
        "country_metrics",
        records_updated=1,
        status="success",
        pulled_at=datetime.now(UTC) - timedelta(hours=2),
    )
    db.commit()
    assert service.is_stale("world_bank", "country_metrics", 24) is False

    service.record(
        "world_bank",
        "country_metrics",
        records_updated=0,
        status="failed",
        pulled_at=datetime.now(UTC),
    )
    db.commit()
    assert service.is_stale("world_bank", "country_metrics", 24) is True
