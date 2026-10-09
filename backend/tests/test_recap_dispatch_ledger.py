"""Crash-window and retry tests for durable recap dispatch reservations."""

import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from app.models.game_session import GameSession, GameTurn
from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.services.recap_dispatch_ledger import (
    RECAP_DISPATCH_LEASE_SECONDS,
    claim_recap_dispatch_lease,
    mark_recap_dispatch_enqueued,
    recover_recap_dispatch_reservations,
    release_recap_dispatch_quota,
    renew_recap_dispatch_lease,
    reserve_recap_dispatch,
)
from app.services.usage_limits import UsageKind
from tests.test_wargame import MOCK_SCENE_TURN_1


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


def test_stale_dispatching_reclaim_preserves_original_quota_charge(db, auth_user):
    session = _session(db, auth_user["user_id"])
    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    first_owner = claim_recap_dispatch_lease(db, session.id)
    db.commit()
    ledger = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    ledger.dispatch_lease_until = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()

    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()
    usage = db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one()
    reclaimed = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()

    assert isinstance(first_owner, str)
    assert usage.video_gens == 1
    assert reclaimed.quota_charged is True
    assert reclaimed.usage_date is not None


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


def test_recap_outbox_recovers_stale_reservation_without_double_charge(db, auth_user, monkeypatch):
    from app.database import SessionLocal
    from app.services import recap_dispatch_ledger as ledger_service

    session = _session(db, auth_user["user_id"])
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            scene=MOCK_SCENE_TURN_1,
            resolved_state={},
        )
    )
    ledger = reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    ledger.updated_at = datetime.now(timezone.utc) - timedelta(
        seconds=RECAP_DISPATCH_LEASE_SECONDS + 1
    )
    db.commit()
    recovery_db = SessionLocal()
    monkeypatch.setattr(ledger_service, "SessionLocal", lambda: recovery_db)
    monkeypatch.setattr(
        "app.services.job_queue.claim_recap_dispatch",
        lambda _session_id: "recovered-recap-claim",
    )

    with patch(
        "app.services.job_queue.enqueue_session_recap",
        return_value="rq:stable-recap",
    ) as enqueue:
        assert recover_recap_dispatch_reservations() == 1
        assert recover_recap_dispatch_reservations() == 0

    enqueue.assert_called_once()
    refreshed = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    usage = db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one()
    assert refreshed.status == "enqueued"
    assert refreshed.quota_charged is True
    assert usage.video_gens == 1


def test_recap_outbox_enqueue_failure_keeps_reservation_retryable(db, auth_user, monkeypatch):
    from app.database import SessionLocal
    from app.services import recap_dispatch_ledger as ledger_service
    from app.services.job_queue import JobQueueUnavailable

    session = _session(db, auth_user["user_id"])
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            scene=MOCK_SCENE_TURN_1,
            resolved_state={},
        )
    )
    ledger = reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    ledger.updated_at = datetime.now(timezone.utc) - timedelta(
        seconds=RECAP_DISPATCH_LEASE_SECONDS + 1
    )
    db.commit()
    recovery_db = SessionLocal()
    monkeypatch.setattr(ledger_service, "SessionLocal", lambda: recovery_db)
    monkeypatch.setattr(
        "app.services.job_queue.claim_recap_dispatch",
        lambda _session_id: "recovered-recap-claim",
    )

    with patch(
        "app.services.job_queue.enqueue_session_recap",
        side_effect=JobQueueUnavailable("queue unavailable"),
    ):
        assert recover_recap_dispatch_reservations() == 0

    refreshed = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    usage = db.query(UserDailyUsage).filter_by(user_id=auth_user["user_id"]).one()
    assert refreshed.status == "reserved"
    assert refreshed.quota_charged is True
    assert refreshed.last_error == "dispatch_retry_failed"
    assert usage.video_gens == 1


def test_recap_dispatch_lease_allows_one_enqueue_owner(db, auth_user):
    session = _session(db, auth_user["user_id"])
    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    first_owner = claim_recap_dispatch_lease(db, session.id)
    assert isinstance(first_owner, str)
    db.commit()
    assert claim_recap_dispatch_lease(db, session.id) is None


def test_recap_dispatch_lease_handles_naive_sqlite_timestamps(db, auth_user):
    session = _session(db, auth_user["user_id"])
    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    first_owner = claim_recap_dispatch_lease(db, session.id)
    assert isinstance(first_owner, str)
    db.commit()
    ledger = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    naive_utc_now = datetime.now(timezone.utc).replace(tzinfo=None)
    ledger.dispatch_lease_until = naive_utc_now + timedelta(seconds=30)
    db.commit()
    db.expire_all()

    assert claim_recap_dispatch_lease(db, session.id) is None
    assert renew_recap_dispatch_lease(db, session.id, first_owner) is True
    db.commit()

    ledger = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    ledger.dispatch_lease_until = naive_utc_now - timedelta(seconds=1)
    db.commit()
    db.expire_all()

    reclaimed_owner = claim_recap_dispatch_lease(db, session.id)
    assert isinstance(reclaimed_owner, str)
    assert reclaimed_owner != first_owner


def test_stale_db_lease_owner_cannot_complete_newer_recovery(db, auth_user):
    session = _session(db, auth_user["user_id"])
    reserve_recap_dispatch(db, session.id, auth_user["user_id"])
    db.commit()

    old_owner = claim_recap_dispatch_lease(db, session.id)
    db.commit()
    ledger = db.query(RecapDispatchLedger).filter_by(session_id=session.id).one()
    ledger.dispatch_lease_until = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()

    new_owner = claim_recap_dispatch_lease(db, session.id)
    db.commit()
    assert isinstance(old_owner, str)
    assert isinstance(new_owner, str)
    assert old_owner != new_owner

    assert renew_recap_dispatch_lease(db, session.id, old_owner) is False
    assert renew_recap_dispatch_lease(db, session.id, new_owner) is True
    db.commit()

    assert (
        mark_recap_dispatch_enqueued(
            db,
            session.id,
            "rq:old",
            owner_token=old_owner,
        )
        is None
    )
    assert db.query(RecapDispatchLedger).filter_by(session_id=session.id).one().status == "dispatching"
