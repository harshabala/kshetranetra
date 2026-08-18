"""HTTP boundary behavior when production media jobs cannot be queued."""

import copy
import pytest
from unittest.mock import patch

from app.database import SessionLocal, get_db
from app.models.game_session import GameSession, GameTurn
from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.schemas.wargame import Scene
from app.services.job_queue import JobQueueUnavailable
from app.services.usage_limits import UsageKind, UsageLimitExceeded, consume
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    SCENARIO_CONFIG,
    _create_ready_scenario,
    _mock_scene_turn_2,
)
from tests.test_wargame_sse import _seed_session


def _fake_execute_decide_with_uncommitted_state(
    db, *, session, current_user, commit=True, **_kwargs
):
    scene = Scene.model_validate(_mock_scene_turn_2())
    session.current_turn = scene.turn
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=scene.turn,
            scene=scene.model_dump(mode="json"),
            resolved_state={
                "player_side": session.player_side,
                "scenario_config": SCENARIO_CONFIG,
                "world_state": {},
            },
        )
    )
    consume(db, current_user.id, UsageKind.LLM_TURN)
    if commit:
        db.commit()
    return scene


def test_start_returns_503_when_scene_images_are_not_scheduled(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)

    with (
        patch("app.routers.wargame.WargameMaster") as master_cls,
        patch(
            "app.routers.wargame.enqueue_scene_images",
            side_effect=JobQueueUnavailable("RQ queue unavailable; job was not scheduled"),
        ),
    ):
        master_cls.return_value.start_game.return_value = scene
        response = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert response.status_code == 503
    assert response.json()["detail"] == "Background job queue unavailable; job was not scheduled"
    assert db.query(GameSession).filter(GameSession.user_id == auth_user["user_id"]).count() == 0
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0


def test_start_persists_session_and_usage_when_scene_images_are_scheduled(
    client_db, db, auth_user
):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)

    with (
        patch("app.routers.wargame.WargameMaster") as master_cls,
        patch("app.routers.wargame.enqueue_scene_images", return_value="rq:scene-1"),
    ):
        master_cls.return_value.start_game.return_value = scene
        response = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert response.status_code == 200
    assert db.query(GameSession).filter(GameSession.user_id == auth_user["user_id"]).count() == 1
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one()
    )
    assert usage.llm_turns == 1


def test_start_usage_race_returns_429_and_rolls_back(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    limit_error = UsageLimitExceeded(
        kind=UsageKind.LLM_TURN,
        limit=1,
        current=1,
        message="Daily llm turn limit reached (1 per day). Try again tomorrow.",
    )

    with (
        patch("app.routers.wargame.WargameMaster") as master_cls,
        patch("app.routers.wargame.enqueue_scene_images", return_value="rq:scene-1"),
        patch("app.routers.wargame.consume", side_effect=limit_error),
        patch("app.routers.wargame.cancel_job") as cancel,
    ):
        master_cls.return_value.start_game.return_value = scene
        response = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert response.status_code == 429
    assert response.json()["detail"] == limit_error.message
    cancel.assert_called_once_with("rq:scene-1")
    assert db.query(GameSession).filter(GameSession.user_id == auth_user["user_id"]).count() == 0
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0


def test_start_commit_failure_cancels_precommit_job_and_rolls_back(
    client_db, db, auth_user, monkeypatch
):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    monkeypatch.setattr(db, "commit", lambda: (_ for _ in ()).throw(RuntimeError("commit failed")))

    with (
        patch("app.routers.wargame.WargameMaster") as master_cls,
        patch("app.routers.wargame.enqueue_scene_images", return_value="rq:scene-1"),
        patch("app.routers.wargame.cancel_job") as cancel,
    ):
        master_cls.return_value.start_game.return_value = scene
        with pytest.raises(RuntimeError, match="commit failed"):
            client_db.post(
                "/api/wargame/start",
                json={"scenario_id": str(scenario.id), "player_side": "IND"},
                headers=auth_user["headers"],
            )

    cancel.assert_called_once_with("rq:scene-1")
    assert db.query(GameSession).filter(GameSession.user_id == auth_user["user_id"]).count() == 0
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0


def test_decide_queue_failure_rolls_back_turn_and_usage(client_db, db, auth_user):
    session = _seed_session(db, auth_user["user_id"])
    session_id = session.id

    with (
        patch(
            "app.routers.wargame.execute_decide",
            side_effect=_fake_execute_decide_with_uncommitted_state,
        ),
        patch(
            "app.routers.wargame.enqueue_scene_images",
            side_effect=JobQueueUnavailable("RQ queue unavailable; job was not scheduled"),
        ),
        ):
        response = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert response.status_code == 503
    assert (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id, GameTurn.turn_number == 2)
        .count()
        == 0
    )
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0


def test_decide_usage_race_returns_429_and_rolls_back(client_db, db, auth_user):
    from app.services import wargame_decide_flow

    session = _seed_session(db, auth_user["user_id"])
    session_id = session.id
    scene = Scene.model_validate(_mock_scene_turn_2())
    limit_error = UsageLimitExceeded(
        kind=UsageKind.LLM_TURN,
        limit=1,
        current=1,
        message="Daily llm turn limit reached (1 per day). Try again tomorrow.",
    )

    def resolve_with_uncommitted_turn(_master, session_db, *, session, **_kwargs):
        session.current_turn = scene.turn
        session_db.add(
            GameTurn(
                session_id=session.id,
                turn_number=scene.turn,
                scene=scene.model_dump(mode="json"),
                resolved_state={"player_side": session.player_side},
            )
        )
        return scene

    with (
        patch.object(wargame_decide_flow.WargameMaster, "resolve_turn", resolve_with_uncommitted_turn),
        patch.object(wargame_decide_flow, "consume", side_effect=limit_error),
    ):
        response = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert response.status_code == 429
    assert response.json()["detail"] == limit_error.message
    assert (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id, GameTurn.turn_number == 2)
        .count()
        == 0
    )


def test_recap_returns_503_when_video_job_is_not_scheduled(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    session = GameSession(
        user_id=auth_user["user_id"],
        scenario_id=scenario.id,
        player_side="IND",
        status="complete",
        current_turn=1,
        title="Test recap",
    )
    db.add(session)
    db.flush()
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            scene=copy.deepcopy(MOCK_SCENE_TURN_1),
            resolved_state={
                "scenario_config": SCENARIO_CONFIG,
                "world_state": {},
                "player_side": "IND",
            },
        )
    )
    db.commit()

    with (
        patch(
            "app.routers.wargame.queue_session_recap",
            return_value={"status": "queued", "_should_dispatch": True},
        ),
        patch(
            "app.routers.wargame.enqueue_session_recap",
            side_effect=JobQueueUnavailable("RQ queue unavailable; job was not scheduled"),
        ),
    ):
        response = client_db.post(
            f"/api/wargame/{session.id}/recap",
            headers=auth_user["headers"],
        )

    assert response.status_code == 503
    assert response.json()["detail"] == "Background job queue unavailable; job was not scheduled"
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.video_gens == 0


def _create_complete_recap_session(db, user_id):
    scenario = _create_ready_scenario(db, user_id)
    session = GameSession(
        user_id=user_id,
        scenario_id=scenario.id,
        player_side="IND",
        status="complete",
        current_turn=1,
        title="Test recap",
    )
    db.add(session)
    db.flush()
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            scene=copy.deepcopy(MOCK_SCENE_TURN_1),
            resolved_state={
                "scenario_config": SCENARIO_CONFIG,
                "world_state": {},
                "player_side": "IND",
            },
        )
    )
    db.flush()
    return session


def test_recap_quota_is_atomic_at_dispatch_and_deduped_requests_do_not_charge(
    client_db, db, auth_user, monkeypatch
):
    monkeypatch.setattr("app.config.settings.video_max_per_user_per_day", 1)
    session = _create_complete_recap_session(db, auth_user["user_id"])
    db.commit()

    with patch("app.routers.wargame.enqueue_session_recap", return_value="background_tasks"):
        first = client_db.post(
            f"/api/wargame/{session.id}/recap",
            headers=auth_user["headers"],
        )
        duplicate = client_db.post(
            f"/api/wargame/{session.id}/recap",
            headers=auth_user["headers"],
        )

    assert first.status_code == 200
    assert duplicate.status_code == 200
    verification_db = SessionLocal()
    try:
        usage = (
            verification_db.query(UserDailyUsage)
            .filter(UserDailyUsage.user_id == auth_user["user_id"])
            .one()
        )
    finally:
        verification_db.close()
    assert usage.video_gens == 1


def test_recap_quota_limit_returns_429_at_dispatch_boundary(client_db, db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.video_max_per_user_per_day", 1)
    first_session = _create_complete_recap_session(db, auth_user["user_id"])
    second_session = _create_complete_recap_session(db, auth_user["user_id"])
    db.commit()

    with patch("app.routers.wargame.enqueue_session_recap", return_value="background_tasks"):
        first = client_db.post(
            f"/api/wargame/{first_session.id}/recap",
            headers=auth_user["headers"],
        )
        usage_after_first = (
            db.query(UserDailyUsage)
            .filter(UserDailyUsage.user_id == auth_user["user_id"])
            .one()
        )
        video_gens_after_first = usage_after_first.video_gens
        limited = client_db.post(
            f"/api/wargame/{second_session.id}/recap",
            headers=auth_user["headers"],
        )

    assert first.status_code == 200
    assert limited.status_code == 429
    assert "limit" in limited.json()["detail"].lower()
    assert video_gens_after_first == 1


def test_recap_enqueue_commit_crash_reuses_durable_quota_reservation(
    client_db, db, auth_user
):
    session = _create_complete_recap_session(db, auth_user["user_id"])
    session_id = session.id
    db.commit()
    try:
        from app.main import app

        def request_db():
            request_session = SessionLocal()
            try:
                yield request_session
            finally:
                request_session.close()

        app.dependency_overrides[get_db] = request_db
        with (
            patch(
                "app.routers.wargame.queue_session_recap",
                return_value={"status": "queued", "_should_dispatch": True},
            ),
            patch("app.routers.wargame.enqueue_session_recap", return_value="rq:stable-recap"),
            patch(
                "app.routers.wargame.mark_recap_dispatch_enqueued",
                side_effect=RuntimeError("simulated crash after enqueue"),
            ),
        ):
            with pytest.raises(RuntimeError, match="simulated crash after enqueue"):
                client_db.post(
                    f"/api/wargame/{session_id}/recap",
                    headers=auth_user["headers"],
                )

        verification_db = SessionLocal()
        try:
            usage = (
                verification_db.query(UserDailyUsage)
                .filter(UserDailyUsage.user_id == auth_user["user_id"])
                .one()
            )
            ledger = (
                verification_db.query(RecapDispatchLedger)
                .filter(RecapDispatchLedger.session_id == session_id)
                .one()
            )
        finally:
            verification_db.close()
        assert usage.video_gens == 1
        assert ledger.status == "reserved"
        assert ledger.quota_charged is True

        with (
            patch(
                "app.routers.wargame.queue_session_recap",
                return_value={"status": "queued", "_should_dispatch": True},
            ),
            patch(
                "app.routers.wargame.enqueue_session_recap",
                return_value="rq-existing:stable-recap",
            ),
        ):
            retry = client_db.post(
                f"/api/wargame/{session_id}/recap",
                headers=auth_user["headers"],
            )

        assert retry.status_code == 200
        verification_db = SessionLocal()
        try:
            usage = (
                verification_db.query(UserDailyUsage)
                .filter(UserDailyUsage.user_id == auth_user["user_id"])
                .one()
            )
            ledger = (
                verification_db.query(RecapDispatchLedger)
                .filter(RecapDispatchLedger.session_id == session_id)
                .one()
            )
        finally:
            verification_db.close()
        assert usage.video_gens == 1
        assert ledger.status == "enqueued"
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_decide_stream_queue_failure_is_http_visible_before_sse_starts(
    client_db, db, auth_user, monkeypatch
):
    session = _seed_session(db, auth_user["user_id"])
    monkeypatch.setattr("app.config.settings.redis_url", "redis://:secret@redis:6379/0")

    with (
        patch(
            "app.routers.wargame.ensure_queue_available",
            side_effect=JobQueueUnavailable("RQ queue unavailable; job was not scheduled"),
        ) as ensure_queue,
        patch("app.routers.wargame.execute_decide") as execute_decide,
        patch("app.routers.wargame.enqueue_scene_images") as enqueue_images,
    ):
        response = client_db.post(
            f"/api/wargame/{session.id}/decide/stream",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert response.status_code == 503
    assert response.json()["detail"] == "Background job queue unavailable; job was not scheduled"
    ensure_queue.assert_called_once_with()
    execute_decide.assert_not_called()
    enqueue_images.assert_not_called()


def test_decide_stream_queue_failure_rolls_back_turn_and_usage(client_db, db, auth_user):
    session = _seed_session(db, auth_user["user_id"])

    with (
        patch("app.routers.wargame.ensure_queue_available"),
        patch(
            "app.routers.wargame.execute_decide",
            side_effect=_fake_execute_decide_with_uncommitted_state,
        ),
        patch(
            "app.routers.wargame.enqueue_scene_images",
            side_effect=JobQueueUnavailable("RQ queue unavailable; job was not scheduled"),
        ),
    ):
        with client_db.stream(
            "POST",
            f"/api/wargame/{session.id}/decide/stream",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        ) as response:
            assert response.status_code == 200
            body = "".join(response.iter_text())

    assert "Background job queue unavailable; job was not scheduled" in body
    assert (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id, GameTurn.turn_number == 2)
        .count()
        == 0
    )
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0
