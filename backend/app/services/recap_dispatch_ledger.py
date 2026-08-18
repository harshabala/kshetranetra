"""Durable recap quota reservation and dispatch idempotency helpers."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.services.usage_limits import UsageKind, consume, utc_today


def _job_id(session_id: UUID) -> str:
    return f"wargame-session-recap:{session_id}"


def reserve_recap_dispatch(
    db: Session,
    session_id: UUID,
    user_id: UUID,
) -> RecapDispatchLedger:
    """Reserve one quota unit, reusing a durable reservation after a crash."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is not None and ledger.quota_charged and ledger.status in {"reserved", "enqueued"}:
        return ledger

    consume(db, user_id, UsageKind.VIDEO_GEN)
    now = datetime.now(timezone.utc)
    if ledger is None:
        ledger = RecapDispatchLedger(
            session_id=session_id,
            user_id=user_id,
            job_id=_job_id(session_id),
            status="reserved",
            attempts=1,
            quota_charged=True,
            reserved_at=now,
            updated_at=now,
        )
        db.add(ledger)
    else:
        ledger.user_id = user_id
        ledger.job_id = _job_id(session_id)
        ledger.status = "reserved"
        ledger.attempts = int(ledger.attempts or 0) + 1
        ledger.quota_charged = True
        ledger.last_error = None
        ledger.reserved_at = now
    db.flush()
    return ledger


def mark_recap_dispatch_enqueued(
    db: Session,
    session_id: UUID,
    _dispatch_mode: str,
) -> RecapDispatchLedger | None:
    """Record enqueue after the reservation is durable; safe to retry."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None:
        return None
    ledger.status = "enqueued"
    ledger.enqueued_at = ledger.enqueued_at or datetime.now(timezone.utc)
    ledger.last_error = None
    db.flush()
    return ledger


def release_recap_dispatch_quota(
    db: Session,
    session_id: UUID,
    *,
    error_code: str,
) -> None:
    """Undo a reservation when enqueue never accepted the job."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None:
        return
    if ledger.quota_charged and ledger.status == "reserved":
        db.execute(
            update(UserDailyUsage)
            .where(
                UserDailyUsage.user_id == ledger.user_id,
                UserDailyUsage.usage_date == utc_today(),
                UserDailyUsage.video_gens > 0,
            )
            .values(video_gens=UserDailyUsage.video_gens - 1)
        )
    ledger.status = "failed"
    ledger.quota_charged = False
    ledger.last_error = error_code
    ledger.updated_at = datetime.now(timezone.utc)
    db.commit()
