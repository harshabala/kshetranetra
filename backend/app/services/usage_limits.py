"""Per-user daily usage caps for LLM turns, image gens, and video gens."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import insert as postgres_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import CompileError, IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user_daily_usage import UserDailyUsage

logger = logging.getLogger(__name__)


class UsageKind(str, Enum):
    LLM_TURN = "llm_turn"
    IMAGE_GEN = "image_gen"
    VIDEO_GEN = "video_gen"


# Rough unit costs (USD) for logging — see docs/UNIT_COST_MODEL.md
_UNIT_COST_USD: dict[UsageKind, float] = {
    UsageKind.LLM_TURN: 0.03,
    UsageKind.IMAGE_GEN: 0.04,
    UsageKind.VIDEO_GEN: 0.50,
}


@dataclass(frozen=True)
class UsageLimitExceeded(Exception):
    """Raised when a user would exceed their daily cap."""

    kind: UsageKind
    limit: int
    current: int
    message: str

    def retry_after_seconds(self) -> int:
        return seconds_until_utc_midnight()


def utc_today() -> date:
    return datetime.now(timezone.utc).date()


def seconds_until_utc_midnight() -> int:
    now = datetime.now(timezone.utc)
    tomorrow = (now + timedelta(days=1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    return max(1, int((tomorrow - now).total_seconds()))


def _limit_for_kind(kind: UsageKind) -> int:
    if kind == UsageKind.LLM_TURN:
        return settings.daily_llm_turns_per_user
    if kind == UsageKind.IMAGE_GEN:
        return settings.daily_image_gens_per_user
    return settings.video_max_per_user_per_day


def _counter_attr(kind: UsageKind) -> str:
    return {
        UsageKind.LLM_TURN: "llm_turns",
        UsageKind.IMAGE_GEN: "image_gens",
        UsageKind.VIDEO_GEN: "video_gens",
    }[kind]


def _dialect_insert(db: Session):
    """Return the native upsert builder for the supported database dialects."""
    dialect = db.get_bind().dialect.name
    if dialect == "postgresql":
        return postgres_insert
    if dialect == "sqlite":
        return sqlite_insert
    return None


def _usage_row_insert(db: Session, user_id: UUID, day: date):
    """Build a zero-counter insert that is safe when two requests create a row."""
    insert_builder = _dialect_insert(db)
    if insert_builder is None:
        return None
    return insert_builder(UserDailyUsage).values(
        user_id=user_id,
        usage_date=day,
        llm_turns=0,
        image_gens=0,
        video_gens=0,
    )


def get_or_create_usage(db: Session, user_id: UUID, *, usage_date: date | None = None) -> UserDailyUsage:
    """Return today's usage row, creating it if missing."""
    day = usage_date or utc_today()
    row = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == user_id, UserDailyUsage.usage_date == day)
        .first()
    )
    if row is not None:
        return row

    insert_statement = _usage_row_insert(db, user_id, day)
    if insert_statement is not None:
        db.execute(
            insert_statement.on_conflict_do_nothing(
                index_elements=[
                    UserDailyUsage.user_id,
                    UserDailyUsage.usage_date,
                ]
            )
        )
        # Query after the upsert so a concurrent first-row creator is treated
        # exactly like the request that won the insert race.
        return (
            db.query(UserDailyUsage)
            .populate_existing()
            .filter(
                UserDailyUsage.user_id == user_id,
                UserDailyUsage.usage_date == day,
            )
            .one()
        )

    # The application supports PostgreSQL and SQLite. Keep a conservative
    # fallback for alternate test/development dialects rather than changing
    # their existing behavior.
    row = UserDailyUsage(user_id=user_id, usage_date=day)
    db.add(row)
    try:
        with db.begin_nested():
            db.flush()
    except IntegrityError:
        row = (
            db.query(UserDailyUsage)
            .filter(
                UserDailyUsage.user_id == user_id,
                UserDailyUsage.usage_date == day,
            )
            .one()
        )
    return row


def current_count(db: Session, user_id: UUID, kind: UsageKind) -> int:
    row = get_or_create_usage(db, user_id)
    return int(getattr(row, _counter_attr(kind)) or 0)


def remaining(db: Session, user_id: UUID, kind: UsageKind) -> int:
    return max(0, _limit_for_kind(kind) - current_count(db, user_id, kind))


def check_can_consume(
    db: Session,
    user_id: UUID,
    kind: UsageKind,
    *,
    amount: int = 1,
) -> None:
    """Raise UsageLimitExceeded if consuming `amount` would exceed the daily cap."""
    if amount <= 0:
        return
    limit = _limit_for_kind(kind)
    current = current_count(db, user_id, kind)
    if current + amount > limit:
        raise _usage_limit_exceeded(kind, limit, current)


def _usage_limit_exceeded(
    kind: UsageKind, limit: int, current: int
) -> UsageLimitExceeded:
    kind_label = kind.value.replace("_", " ")
    return UsageLimitExceeded(
        kind=kind,
        limit=limit,
        current=current,
        message=(
            f"Daily {kind_label} limit reached ({limit} per day). "
            "Try again tomorrow."
        ),
    )


def consume(
    db: Session,
    user_id: UUID,
    kind: UsageKind,
    *,
    amount: int = 1,
) -> UserDailyUsage:
    """Atomically increment usage, including first-row creation.

    PostgreSQL and SQLite execute the cap predicate as part of an
    ``INSERT ... ON CONFLICT DO UPDATE`` statement. The database therefore
    serializes concurrent requests for the same ``(user_id, usage_date)`` row;
    a read-then-write check would allow two requests to spend the final unit.
    """
    if amount <= 0:
        return get_or_create_usage(db, user_id)

    attr = _counter_attr(kind)
    limit = _limit_for_kind(kind)
    if amount > limit:
        # Avoid inserting a row that can never represent a successful spend.
        raise _usage_limit_exceeded(kind, limit, 0)

    insert_builder = _dialect_insert(db)
    if insert_builder is None:
        # Alternate dialects do not participate in the production guarantee;
        # preserve compatibility with the previous ORM path for local tools.
        check_can_consume(db, user_id, kind, amount=amount)
        row = get_or_create_usage(db, user_id)
        setattr(row, attr, int(getattr(row, attr) or 0) + amount)
        db.flush()
        _maybe_log_estimated_spend(row)
        return row

    day = utc_today()
    counter = getattr(UserDailyUsage, attr)
    statement = insert_builder(UserDailyUsage).values(
        user_id=user_id,
        usage_date=day,
        llm_turns=amount if kind == UsageKind.LLM_TURN else 0,
        image_gens=amount if kind == UsageKind.IMAGE_GEN else 0,
        video_gens=amount if kind == UsageKind.VIDEO_GEN else 0,
    )
    statement = statement.on_conflict_do_update(
        index_elements=[UserDailyUsage.user_id, UserDailyUsage.usage_date],
        set_={
            attr: counter + amount,
            "updated_at": datetime.now(timezone.utc),
        },
        where=counter + amount <= limit,
    )

    try:
        # RETURNING distinguishes a successful insert/update from an existing
        # row whose cap predicate evaluated false without a second race-prone
        # read-before-write decision.
        result = db.execute(statement.returning(UserDailyUsage.id))
        changed_id = result.scalar_one_or_none()
    except (CompileError, NotImplementedError):
        # Kept for older SQLite builds without RETURNING support. The upsert
        # predicate remains atomic; rowcount only supplies the outcome signal.
        result = db.execute(statement)
        changed_id = True if result.rowcount else None

    row = (
        db.query(UserDailyUsage)
        .populate_existing()
        .filter(
            UserDailyUsage.user_id == user_id,
            UserDailyUsage.usage_date == day,
        )
        .one_or_none()
    )
    current = int(getattr(row, attr) or 0) if row is not None else 0
    if changed_id is None:
        raise _usage_limit_exceeded(kind, limit, current)
    if row is None:
        # A successful RETURNING result must have a row visible in this
        # transaction. Treat an impossible mismatch as an explicit failure.
        raise RuntimeError("Usage increment succeeded but the usage row was not found")

    _maybe_log_estimated_spend(row)
    return row


def estimated_daily_usd(row: UserDailyUsage) -> float:
    return round(
        row.llm_turns * _UNIT_COST_USD[UsageKind.LLM_TURN]
        + row.image_gens * _UNIT_COST_USD[UsageKind.IMAGE_GEN]
        + row.video_gens * _UNIT_COST_USD[UsageKind.VIDEO_GEN],
        4,
    )


def _maybe_log_estimated_spend(row: UserDailyUsage) -> None:
    cap = settings.daily_estimated_usd_cap
    if cap is None:
        return
    estimate = estimated_daily_usd(row)
    if estimate >= cap:
        logger.warning(
            "User %s estimated daily AI spend $%.2f at or above cap $%.2f "
            "(llm=%d image=%d video=%d)",
            row.user_id,
            estimate,
            cap,
            row.llm_turns,
            row.image_gens,
            row.video_gens,
        )


def raise_usage_limit_http(exc: UsageLimitExceeded) -> None:
    """Map UsageLimitExceeded to HTTP 429 with Retry-After (UTC midnight)."""
    raise HTTPException(
        status_code=429,
        detail=exc.message,
        headers={"Retry-After": str(exc.retry_after_seconds())},
    ) from exc


def public_usage_snapshot(db: Session, user_id: UUID) -> dict:
    """Return current counts and limits for admin/debug surfaces."""
    row = get_or_create_usage(db, user_id)
    return {
        "usage_date": row.usage_date.isoformat(),
        "llm_turns": row.llm_turns,
        "llm_turns_limit": settings.daily_llm_turns_per_user,
        "image_gens": row.image_gens,
        "image_gens_limit": settings.daily_image_gens_per_user,
        "video_gens": row.video_gens,
        "video_gens_limit": settings.video_max_per_user_per_day,
        "estimated_usd": estimated_daily_usd(row),
        "estimated_usd_cap": settings.daily_estimated_usd_cap,
    }
