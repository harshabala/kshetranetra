import pytest

from app.services.escalation_engine import (
    EscalationMovementError,
    legacy_escalation_ladder,
    nuclear_threshold_for,
    validate_ladder_movement,
)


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
