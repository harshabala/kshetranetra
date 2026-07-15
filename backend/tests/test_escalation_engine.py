import pytest

from app.services.escalation_engine import (
    EscalationMovementError,
    legacy_escalation_ladder,
    nuclear_threshold_for,
    validate_ladder_movement,
)
from app.schemas.wargame import GameStateSnapshot, Scene
from app.services.wargame_mechanics import process_player_decision
from tests.test_wargame import MOCK_SCENE_TURN_1, WORLD_STATE, _mock_scene_turn_2


CURATED_LADDER = {
    "rungs": [
        {"level": 1, "id": "normal", "signals": ["routine posture"], "off_ramps": []},
        {"level": 2, "id": "alert", "signals": ["alert"], "off_ramps": ["hotline"]},
        {"level": 3, "id": "crisis", "signals": ["mobilization"], "off_ramps": ["talks"]},
        {"level": 4, "id": "limited", "signals": ["limited force"], "off_ramps": ["ceasefire"]},
        {"level": 5, "id": "nuclear", "signals": ["nuclear signal"], "off_ramps": ["restraint"]},
    ],
    "legal_transitions": {"1": [1, 2], "2": [1, 2, 3], "3": [2, 3, 4], "4": [3, 4, 5], "5": [4, 5]},
    "nuclear_threshold": 5,
}


def test_rejects_jump_not_allowed_by_ladder():
    with pytest.raises(EscalationMovementError, match="not legal"):
        validate_ladder_movement(1, 4, CURATED_LADDER)


def test_allows_explicit_legal_transition_and_exposes_off_ramps():
    movement = validate_ladder_movement(2, 3, CURATED_LADDER)

    assert movement.current_level == 3
    assert movement.signals == ("mobilization",)
    assert movement.off_ramps == ("talks",)


def test_maps_nuclear_gate_from_ladder_not_actor_name():
    assert nuclear_threshold_for(CURATED_LADDER) == 5
    assert nuclear_threshold_for(legacy_escalation_ladder()) == 7


def test_legacy_ten_level_sessions_remain_compatible():
    legacy = legacy_escalation_ladder()
    movement = validate_ladder_movement(4, 5, legacy)

    assert movement.current_level == 5
    assert len(legacy["rungs"]) == 10


def _state(config: dict) -> GameStateSnapshot:
    return GameStateSnapshot(
        scenario_config=config,
        world_state=WORLD_STATE,
        player_side="IND",
        scenario_title="test",
    )


def test_resolved_curated_transition_is_enforced(db):
    config = {"scenario_pack": {"slug": "test-pack", "version": 1}, "escalation_overlay": CURATED_LADDER}
    prior = Scene.model_validate(MOCK_SCENE_TURN_1 | {"escalation_level": 2})
    next_scene = Scene.model_validate(_mock_scene_turn_2() | {"escalation_level": 3})

    resolved, state, _ = process_player_decision(
        db, scene=next_scene, prior_scene=prior, choice=None, state=_state(config)
    )

    assert resolved.escalation_level == 3
    assert state.escalation_history == [2, 3]


def test_illegal_curated_resolved_transition_is_rejected(db):
    config = {"scenario_pack": {"slug": "test-pack", "version": 1}, "escalation_overlay": CURATED_LADDER}
    prior = Scene.model_validate(MOCK_SCENE_TURN_1 | {"escalation_level": 1})
    illegal = Scene.model_validate(_mock_scene_turn_2() | {"escalation_level": 5})

    with pytest.raises(EscalationMovementError, match="not legal"):
        process_player_decision(db, scene=illegal, prior_scene=prior, choice=None, state=_state(config))


def test_curated_nuclear_adjudication_preserves_rung_sixteen(db):
    rungs = [
        {"level": level, "id": str(level), "signals": [], "off_ramps": []}
        for level in range(1, 17)
    ]
    ladder = {
        "rungs": rungs,
        "legal_transitions": {str(level): [level] for level in range(1, 17)},
        "nuclear_threshold": 13,
    }
    ladder["legal_transitions"]["15"] = [15, 16]
    config = {"scenario_pack": {"slug": "test-pack", "version": 1}, "escalation_overlay": ladder}
    prior = Scene.model_validate(MOCK_SCENE_TURN_1 | {"escalation_level": 15})
    scene = Scene.model_validate(_mock_scene_turn_2() | {"escalation_level": 16})
    nuclear_choice = scene.choices[0].model_copy(update={"domain": "nuclear"})

    resolved, _state_after, _ = process_player_decision(
        db,
        scene=scene,
        prior_scene=prior,
        choice=nuclear_choice,
        state=_state(config),
        nuclear_release_confirmed=True,
    )

    assert resolved.escalation_level == 16
