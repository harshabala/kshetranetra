"""Per-user daily usage caps for LLM turns, image gens, and video gens."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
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


def _global_cap_for_kind(kind: UsageKind) -> int:
    if kind == UsageKind.LLM_TURN:
        return settings.global_daily_llm_calls_cap
    if kind == UsageKind.IMAGE_GEN:
        return settings.global_daily_image_gens_cap
    return settings.global_daily_video_gens_cap


def _is_smoke_user(db: Session, user_id: UUID) -> bool:
    from app.models.user import User

    return db.execute(select(User.role).where(User.id == user_id)).scalar_one_or_none() == "smoke"


def _check_global_cap(
    db: Session, kind: UsageKind, amount: int, day: date, user_id: UUID | None = None
) -> None:
    """Service-wide circuit breaker; 0 disables it for that kind."""
    cap = _global_cap_for_kind(kind)
    if cap <= 0:
        return
    if user_id is not None and _is_smoke_user(db, user_id):
        return
    from app.models.user import User

    counter = getattr(UserDailyUsage, _counter_attr(kind))
    # The deploy smoke account only runs zero-cost mock work; keep it out of
    # the service-wide budget so deploys neither consume nor get blocked by it.
    # (It remains bounded by its own per-user daily caps.)
    smoke_users = select(User.id).where(User.role == "smoke")
    total = int(
        db.execute(
            select(func.coalesce(func.sum(counter), 0)).where(
                UserDailyUsage.usage_date == day,
                UserDailyUsage.user_id.not_in(smoke_users),
            )
        ).scalar_one()
    )
    if total + amount > cap:
        logger.warning(
            "Global daily %s cap reached (%d/%d); refusing new work", kind.value, total, cap
        )
        raise UsageLimitExceeded(
            kind=kind,
            limit=cap,
            current=total,
            message=(
                "The service has reached its daily AI capacity. Try again after "
                "midnight UTC."
            ),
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

    row = UserDailyUsage(user_id=user_id, usage_date=day)
    try:
        # The unique key makes creation safe across API processes. A savepoint
        # lets a losing concurrent insert recover without rolling back the
        # caller's surrounding transaction.
        with db.begin_nested():
            db.add(row)
            db.flush()
    except IntegrityError:
        row = None

    if row is not None and row in db:
        return row
    return (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == user_id, UserDailyUsage.usage_date == day)
        .one()
    )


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
    _check_global_cap(db, kind, amount, utc_today(), user_id)
    limit = _limit_for_kind(kind)
    current = current_count(db, user_id, kind)
    if current + amount > limit:
        kind_label = kind.value.replace("_", " ")
        raise UsageLimitExceeded(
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
    """Atomically check and increment usage; raises UsageLimitExceeded if over cap."""
    if amount <= 0:
        return get_or_create_usage(db, user_id)

    day = utc_today()
    _check_global_cap(db, kind, amount, day, user_id)
    # Ensure the unique (user, day) row exists before the conditional update.
    # The increment itself is a single SQL statement, so concurrent callers
    # cannot both pass a Python-side read/check and exceed the cap.
    get_or_create_usage(db, user_id, usage_date=day)
    attr = _counter_attr(kind)
    counter = getattr(UserDailyUsage, attr)
    result = db.execute(
        update(UserDailyUsage)
        .where(
            UserDailyUsage.user_id == user_id,
            UserDailyUsage.usage_date == day,
            counter + amount <= _limit_for_kind(kind),
        )
        .values({attr: counter + amount})
    )
    if result.rowcount != 1:
        row = db.execute(
            select(UserDailyUsage)
            .where(
                UserDailyUsage.user_id == user_id,
                UserDailyUsage.usage_date == day,
            )
        ).scalar_one()
        current = int(getattr(row, attr) or 0)
        kind_label = kind.value.replace("_", " ")
        raise UsageLimitExceeded(
            kind=kind,
            limit=_limit_for_kind(kind),
            current=current,
            message=(
                f"Daily {kind_label} limit reached ({_limit_for_kind(kind)} per day). "
                "Try again tomorrow."
            ),
        )

    row = db.execute(
        select(UserDailyUsage)
        .where(
            UserDailyUsage.user_id == user_id,
            UserDailyUsage.usage_date == day,
        )
    ).scalar_one()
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
