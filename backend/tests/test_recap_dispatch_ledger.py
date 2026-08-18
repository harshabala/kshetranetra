"""Crash-window and retry tests for durable recap dispatch reservations."""

import uuid

from app.models.game_session import GameSession
from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.services.recap_dispatch_ledger import (
    release_recap_dispatch_quota,
    reserve_recap_dispatch,
)
from app.services.usage_limits import UsageKind


def _session(db, user_id):
    session = GameSession(
        id=uuid.uuid4(),
        user_id=user_id,
        player_side="IND",
        status="complete",
        current_turn=1,
    )
    db.add(session)
    db.flush()
    return session


def test_recap_reservation_is_idempotent_across_enqueue_commit_failure(db, auth_user):
    session = _session(db, auth_user["user_id"])

    first = reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()
    second = reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    assert first.id == second.id
    assert second.status == "reserved"
    assert second.quota_charged is True
    usage = db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one()
    assert usage.video_gens == 1


def test_recap_enqueue_failure_releases_quota_and_retry_recharges_once(db, auth_user):
    session = _session(db, auth_user["user_id"])
    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    release_recap_dispatch_quota(db, session.id, error_code="queue_unavailable")
    usage = db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one()
    ledger = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    assert usage.video_gens == 0
    assert ledger.status == "failed"
    assert ledger.quota_charged is False

    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()
    assert db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one().video_gens == 1
