"""SSE decide stream — phase events and completion."""

import copy
from unittest.mock import patch

from app.schemas.wargame import Scene
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    SCENARIO_CONFIG,
    WORLD_STATE,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


def _seed_session(db, user_id):
    scenario = _create_ready_scenario(db, user_id)
    from app.models.game_session import GameSession, GameTurn

    session = GameSession(
        user_id=user_id,
        scenario_id=scenario.id,
        player_side="IND",
        status="active",
        current_turn=1,
    )
    db.add(session)
    db.flush()
    turn1 = GameTurn(
        session_id=session.id,
        turn_number=1,
        scene=copy.deepcopy(MOCK_SCENE_TURN_1),
        resolved_state={
            "scenario_config": SCENARIO_CONFIG,
            "world_state": WORLD_STATE,
            "player_side": "IND",
            "cumulative_score": 0,
            "scenario_title": "Test",
            "escalation_history": [4],
            "nuclear_release_authorized": False,
            "decisive_factors": [],
        },
    )
    db.add(turn1)
    db.commit()
    return session


def test_decide_stream_emits_phases_and_complete(client_db, db, auth_user):
    session = _seed_session(db, auth_user["user_id"])
    turn2 = Scene.model_validate(_mock_scene_turn_2())

    def _resolve(*_args, on_progress=None, **_kwargs):
        if on_progress:
            on_progress("adjudicating")
            on_progress("validating")
            on_progress("preparing")
        return turn2

    with patch("app.services.wargame_decide_flow.WargameMaster") as master_cls:
        master_cls.return_value.resolve_turn.side_effect = _resolve
        with patch("app.routers.wargame.enqueue_scene_images"):
            with client_db.stream(
                "POST",
                f"/api/wargame/{session.id}/decide/stream",
                json={"choice_id": "c1", "acting_turn": 1},
                headers=auth_user["headers"],
            ) as response:
                assert response.status_code == 200
                body = "".join(response.iter_text())

    assert "event: phase" in body
    assert "adjudicating" in body
    assert "validating" in body
    assert "preparing" in body
    assert "event: complete" in body