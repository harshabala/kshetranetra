"""Durable recap quota reservation and dispatch idempotency helpers."""

from __future__ import annotations

import logging
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.services.usage_limits import UsageKind, consume, utc_today


RECAP_DISPATCH_LEASE_SECONDS = 60
logger = logging.getLogger(__name__)


def _job_id(session_id: UUID) -> str:
    return f"wargame-session-recap:{session_id}"


def _as_utc(value: datetime) -> datetime:
    """Treat naive SQLite timestamps as UTC before comparing leases."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _lease_is_active(lease_until: datetime | None, now: datetime) -> bool:
    return lease_until is not None and _as_utc(lease_until) > now


def persist_recap_status(
    db: Session,
    session_id: UUID,
    payload: dict,
) -> bool:
    """Persist the authoritative recap status for an existing reservation."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None:
        return False
    ledger.recap_status_payload = dict(payload)
    ledger.updated_at = datetime.now(timezone.utc)
    db.flush()
    return True


def read_recap_status(session_id: UUID) -> dict | None:
    """Read recap status from the durable ledger, if a reservation exists."""
    db = SessionLocal()
    try:
        ledger = (
            db.query(RecapDispatchLedger)
            .filter(RecapDispatchLedger.session_id == session_id)
            .one_or_none()
        )
        payload = ledger.recap_status_payload if ledger is not None else None
        return dict(payload) if isinstance(payload, dict) else None
    except Exception:
        logger.exception("Unable to read durable recap status session=%s", session_id)
        return None
    finally:
        db.close()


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
    if ledger is not None and ledger.quota_charged:
        return ledger

    consume(db, user_id, UsageKind.VIDEO_GEN)
    now = datetime.now(timezone.utc)
    if ledger is None:
        ledger = RecapDispatchLedger(
            session_id=session_id,
            user_id=user_id,
            usage_date=utc_today(),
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
        ledger.usage_date = utc_today()
        ledger.job_id = _job_id(session_id)
        ledger.status = "reserved"
        ledger.attempts = int(ledger.attempts or 0) + 1
        ledger.quota_charged = True
        ledger.last_error = None
        ledger.reserved_at = now
    db.flush()
    return ledger


def claim_recap_dispatch_lease(db: Session, session_id: UUID) -> str | None:
    """Atomically claim the enqueue handoff and return its fencing token."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None or not ledger.quota_charged:
        return None
    now = datetime.now(timezone.utc)
    if ledger.status == "enqueued":
        return None
    if (
        ledger.status == "dispatching"
        and _lease_is_active(ledger.dispatch_lease_until, now)
    ):
        return None
    owner_token = secrets.token_urlsafe(32)
    ledger.status = "dispatching"
    ledger.dispatch_lease_until = now + timedelta(seconds=RECAP_DISPATCH_LEASE_SECONDS)
    ledger.dispatch_owner_token = owner_token
    ledger.attempts = int(ledger.attempts or 0) + 1
    ledger.updated_at = now
    db.flush()
    return owner_token


def renew_recap_dispatch_lease(
    db: Session,
    session_id: UUID,
    owner_token: str,
) -> bool:
    """Extend only the current, unexpired database lease owner."""
    now = datetime.now(timezone.utc)
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(
            RecapDispatchLedger.session_id == session_id,
            RecapDispatchLedger.status == "dispatching",
            RecapDispatchLedger.dispatch_owner_token == owner_token,
        )
        .with_for_update()
        .one_or_none()
    )
    if ledger is None or not _lease_is_active(ledger.dispatch_lease_until, now):
        return False
    ledger.dispatch_lease_until = now + timedelta(seconds=RECAP_DISPATCH_LEASE_SECONDS)
    ledger.updated_at = now
    db.flush()
    return True


def mark_recap_dispatch_enqueued(
    db: Session,
    session_id: UUID,
    _dispatch_mode: str,
    *,
    owner_token: str,
) -> RecapDispatchLedger | None:
    """Record enqueue only for the current, unexpired lease owner."""
    now = datetime.now(timezone.utc)
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(
            RecapDispatchLedger.session_id == session_id,
            RecapDispatchLedger.status == "dispatching",
            RecapDispatchLedger.dispatch_owner_token == owner_token,
        )
        .with_for_update()
        .one_or_none()
    )
    if ledger is None or not _lease_is_active(ledger.dispatch_lease_until, now):
        return None
    ledger.status = "enqueued"
    ledger.dispatch_lease_until = None
    ledger.dispatch_owner_token = None
    ledger.enqueued_at = ledger.enqueued_at or datetime.now(timezone.utc)
    ledger.last_error = None
    db.flush()
    return ledger


def release_recap_dispatch_quota(
    db: Session,
    session_id: UUID,
    *,
    error_code: str,
    owner_token: str | None = None,
) -> bool:
    """Undo a reservation when enqueue never accepted the job."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None:
        return False
    now = datetime.now(timezone.utc)
    if ledger.status == "dispatching":
        if (
            not owner_token
            or ledger.dispatch_owner_token != owner_token
            or not _lease_is_active(ledger.dispatch_lease_until, now)
        ):
            return False
    elif ledger.status != "reserved":
        return False
    if ledger.quota_charged and ledger.status in {"reserved", "dispatching"}:
        db.execute(
            update(UserDailyUsage)
            .where(
                UserDailyUsage.user_id == ledger.user_id,
                UserDailyUsage.usage_date == ledger.usage_date,
                UserDailyUsage.video_gens > 0,
            )
            .values(video_gens=UserDailyUsage.video_gens - 1)
        )
    ledger.status = "failed"
    ledger.quota_charged = False
    ledger.dispatch_lease_until = None
    ledger.dispatch_owner_token = None
    ledger.last_error = error_code
    ledger.updated_at = datetime.now(timezone.utc)
    db.commit()
    return True


def mark_recap_dispatch_retryable(
    db: Session,
    session_id: UUID,
    *,
    error_code: str,
    owner_token: str | None = None,
) -> bool:
    """Keep the reservation charged while an autonomous outbox retry is pending."""
    ledger = (
        db.query(RecapDispatchLedger)
        .filter(RecapDispatchLedger.session_id == session_id)
        .with_for_update()
        .one_or_none()
    )
    if ledger is None:
        return False
    now = datetime.now(timezone.utc)
    if ledger.status == "dispatching":
        if (
            not owner_token
            or ledger.dispatch_owner_token != owner_token
            or not _lease_is_active(ledger.dispatch_lease_until, now)
        ):
            return False
    elif ledger.status != "reserved":
        return False
    ledger.status = "reserved"
    ledger.dispatch_lease_until = None
    ledger.dispatch_owner_token = None
    ledger.last_error = error_code
    ledger.updated_at = datetime.now(timezone.utc)
    db.commit()
    return True


def recover_recap_dispatch_reservations(*, limit: int = 50) -> int:
    """Recover stale charged reservations without requiring another API request."""
    from app.models.game_session import GameSession, GameTurn
    from app.schemas.wargame import Scene
    from app.services.job_queue import claim_recap_dispatch, enqueue_session_recap

    db = SessionLocal()
    recovered = 0
    try:
        now = datetime.now(timezone.utc)
        candidates = (
            db.query(RecapDispatchLedger)
            .filter(
                RecapDispatchLedger.quota_charged.is_(True),
                RecapDispatchLedger.status.in_({"reserved", "dispatching"}),
            )
            .order_by(RecapDispatchLedger.updated_at)
            .limit(limit)
            .all()
        )
        for candidate in candidates:
            ledger = (
                db.query(RecapDispatchLedger)
                .filter(RecapDispatchLedger.id == candidate.id)
                .with_for_update()
                .one_or_none()
            )
            if ledger is None:
                continue
            lease_expired = (
                ledger.status == "reserved"
                and _as_utc(ledger.updated_at)
                <= now - timedelta(seconds=RECAP_DISPATCH_LEASE_SECONDS)
            ) or (
                ledger.status == "dispatching"
                and not _lease_is_active(ledger.dispatch_lease_until, now)
            )
            if not lease_expired:
                continue
            session = db.get(GameSession, ledger.session_id)
            if session is None:
                db.execute(
                    update(UserDailyUsage)
                    .where(
                        UserDailyUsage.user_id == ledger.user_id,
                        UserDailyUsage.usage_date == ledger.usage_date,
                        UserDailyUsage.video_gens > 0,
                    )
                    .values(video_gens=UserDailyUsage.video_gens - 1)
                )
                ledger.status = "failed"
                ledger.quota_charged = False
                ledger.dispatch_lease_until = None
                ledger.dispatch_owner_token = None
                ledger.last_error = "session_missing"
                ledger.updated_at = datetime.now(timezone.utc)
                db.commit()
                continue
            turns = (
                db.query(GameTurn)
                .filter(GameTurn.session_id == session.id)
                .order_by(GameTurn.turn_number)
                .all()
            )
            scenes = [Scene.model_validate(turn.scene) for turn in turns]
            ledger.status = "dispatching"
            ledger.dispatch_lease_until = now + timedelta(
                seconds=RECAP_DISPATCH_LEASE_SECONDS
            )
            dispatch_owner_token = secrets.token_urlsafe(32)
            ledger.dispatch_owner_token = dispatch_owner_token
            ledger.attempts = int(ledger.attempts or 0) + 1
            ledger.updated_at = now
            db.commit()
            try:
                claim_token = claim_recap_dispatch(session.id)
                if not claim_token:
                    mark_recap_dispatch_retryable(
                        db,
                        session.id,
                        error_code="claim_unavailable",
                        owner_token=dispatch_owner_token,
                    )
                    continue
                enqueue_session_recap(
                    session.id,
                    scenes,
                    claim_token=claim_token,
                )
            except Exception as exc:
                logger.warning(
                    "Recap outbox dispatch retry failed session=%s: %s",
                    session.id,
                    exc,
                )
                mark_recap_dispatch_retryable(
                    db,
                    session.id,
                    error_code="dispatch_retry_failed",
                    owner_token=dispatch_owner_token,
                )
                continue
            mark_recap_dispatch_enqueued(
                db,
                session.id,
                "outbox",
                owner_token=dispatch_owner_token,
            )
            db.commit()
            recovered += 1
        return recovered
    finally:
        db.close()
