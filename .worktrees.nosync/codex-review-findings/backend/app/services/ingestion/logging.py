from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.models.ingestion import DataIngestionLog


def _normalize_entity_key(entity_key: str | None) -> str | None:
    if entity_key is None:
        return None
    normalized = str(entity_key).strip()
    return normalized or None


def _coerce_utc(value: datetime | None) -> datetime:
    if value is None:
        return datetime.now(UTC)
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def get_latest_log(
    db: Session,
    source: str,
    entity_type: str,
    entity_key: str | None = None,
) -> DataIngestionLog | None:
    normalized_key = _normalize_entity_key(entity_key)

    query = db.query(DataIngestionLog).filter(
        DataIngestionLog.source == source,
        DataIngestionLog.entity_type == entity_type,
    )

    if normalized_key is None:
        query = query.filter(DataIngestionLog.entity_key.is_(None))
    else:
        query = query.filter(DataIngestionLog.entity_key == normalized_key)

    return query.order_by(
        DataIngestionLog.last_pulled_at.desc(),
        DataIngestionLog.id.desc(),
    ).first()


def is_fresh(
    log: DataIngestionLog | None,
    max_age_hours: float,
    now: datetime | None = None,
) -> bool:
    if log is None:
        return False
    if log.status != "success":
        return False

    age_limit = timedelta(hours=max(0.0, float(max_age_hours)))
    current_time = _coerce_utc(now)
    pulled_at = _coerce_utc(log.last_pulled_at)
    return current_time - pulled_at <= age_limit


def is_stale(
    log: DataIngestionLog | None,
    max_age_hours: float,
    now: datetime | None = None,
) -> bool:
    return not is_fresh(log, max_age_hours, now=now)


def record_pull(
    db: Session,
    source: str,
    entity_type: str,
    records_updated: int,
    status: str = "success",
    entity_key: str | None = None,
    pulled_at: datetime | None = None,
) -> DataIngestionLog:
    log = DataIngestionLog(
        source=source,
        entity_type=entity_type,
        entity_key=_normalize_entity_key(entity_key),
        last_pulled_at=_coerce_utc(pulled_at),
        records_updated=int(records_updated),
        status=status,
    )
    db.add(log)
    db.flush()
    return log


class IngestionLogService:
    def __init__(self, db: Session):
        self.db = db

    def latest_log(self, source: str, entity_type: str, entity_key: str | None = None) -> DataIngestionLog | None:
        return get_latest_log(self.db, source, entity_type, entity_key)

    def is_fresh(self, source: str, entity_type: str, max_age_hours: float, entity_key: str | None = None) -> bool:
        latest = get_latest_log(self.db, source, entity_type, entity_key)
        return is_fresh(latest, max_age_hours)

    def is_stale(self, source: str, entity_type: str, max_age_hours: float, entity_key: str | None = None) -> bool:
        return not self.is_fresh(source, entity_type, max_age_hours, entity_key)

    def record(
        self,
        source: str,
        entity_type: str,
        *,
        records_updated: int = 0,
        status: str = "success",
        entity_key: str | None = None,
        pulled_at: datetime | None = None,
    ) -> DataIngestionLog:
        return record_pull(
            self.db,
            source,
            entity_type,
            records_updated=records_updated,
            status=status,
            entity_key=entity_key,
            pulled_at=pulled_at,
        )
