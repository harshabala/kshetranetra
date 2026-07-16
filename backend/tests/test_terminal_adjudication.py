"""Regression coverage for terminal authority in curated and legacy games."""

from unittest.mock import patch

import pytest

from app.models.game_session import GameSession, GameTurn
from app.seed.seed_loader import seed_scenario_packs
from app.services.adjudication import BindingAdjudication
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


def _binding(success_probability: float) -> BindingAdjudication:
    return BindingAdjudication(
        force_modifier=0.0,
        terrain_modifier=0.0,
        logistics_modifier=0.0,
        doctrine_modifier=0.0,
        roll=0.0,
        success_probability=success_probability,
        rationale=["test mechanics"],
    )


@pytest.mark.parametrize(
    ("success_probability", "white_outcome"),
    [(0.75, "victory"), (0.25, "defeat")],
)
def test_curated_resolve_persists_no_terminal_from_same_direction_white_claim(
    client_db, db, auth_user, success_probability, white_outcome,
):
    """White cannot complete a curated session before forced mechanics do."""
    seed_scenario_packs(db)
    raw_turn_two = _mock_scene_turn_2() | {
        "outcome": white_outcome,
        "score_delta": 5 if white_outcome == "victory" else -5,
        "escalation_level": 4,
    }

    with (
        patch("app.services.wargame_llm_client.create_llm_adapter") as adapter,
        patch(
            "app.services.wargame_master.compute_binding_adjudication",
            return_value=_binding(success_probability),
        ),
    ):
        adapter.return_value.complete.side_effect = [
            MOCK_SCENE_TURN_1 | {"escalation_level": 4}, raw_turn_two,
        ]
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "ind-chn", "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        resolved = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resolved.status_code == 200, resolved.text
    assert resolved.json()["outcome"] is None
    session = db.get(GameSession, session_id)
    stored_turn = db.query(GameTurn).filter_by(session_id=session_id, turn_number=2).one()
    assert session.status == "active"
    assert session.outcome is None
    assert stored_turn.scene["outcome"] is None


def test_legacy_resolve_and_turn_replay_remain_unchanged(client_db, db, auth_user):
    """The curated terminal guard must not alter legacy resolve/replay records."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, _mock_scene_turn_2()]
        start = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        resolved = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resolved.status_code == 200, resolved.text
    turns = client_db.get(
        f"/api/wargame/{session_id}/turns", headers=auth_user["headers"],
    )
    assert turns.status_code == 200
    records = turns.json()["turns"]
    assert [record["turn_number"] for record in records] == [1, 2]
    assert records[1]["scene"]["score_delta"] == 5
    session = db.get(GameSession, session_id)
    assert session.scenario_pack_slug is None
    assert session.scenario_pack_version is None
