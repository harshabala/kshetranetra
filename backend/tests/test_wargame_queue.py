"""HTTP boundary behavior when production media jobs cannot be queued."""

import copy
from unittest.mock import patch

from app.models.game_session import GameSession, GameTurn
from app.schemas.wargame import Scene
from app.services.job_queue import JobQueueUnavailable
from tests.test_wargame import MOCK_SCENE_TURN_1, SCENARIO_CONFIG, _create_ready_scenario
from tests.test_wargame_sse import _seed_session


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
        patch("app.routers.wargame.queue_session_recap", return_value={"status": "queued"}),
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
