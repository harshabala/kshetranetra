from app.schemas.wargame import GameStateSnapshot, HiddenObjective
from app.services.wargame_events import (
    RANDOM_EVENT_CHANCE,
    apply_turn_extras,
    evaluate_hidden_objective,
    maybe_inject_random_event,
)
from tests.test_wargame import MOCK_SCENE_TURN_1, SCENARIO_CONFIG, WORLD_STATE
from app.schemas.wargame import Scene


def _scene(**updates) -> Scene:
    return Scene.model_validate({**MOCK_SCENE_TURN_1, **updates})


def _state(**updates) -> GameStateSnapshot:
    base = GameStateSnapshot(
        scenario_config=SCENARIO_CONFIG,
        world_state=WORLD_STATE,
        player_side="IND",
        hidden_objective=HiddenObjective(
            id="de-escalate-no-nuclear",
            label="De-escalate below level 5 without nuclear release",
            reveal_at_turn=3,
        ),
    )
    return base.model_copy(update=updates)


def test_maybe_inject_random_event_below_escalation_threshold():
    assert maybe_inject_random_event(escalation_level=3, rng=lambda: 0.0) is None


def test_maybe_inject_random_event_when_roll_succeeds():
    event = maybe_inject_random_event(escalation_level=4, rng=lambda: 0.0)
    assert event is not None
    assert ":" in event


def test_maybe_inject_random_event_when_roll_fails():
    assert (
        maybe_inject_random_event(
            escalation_level=5,
            rng=lambda: RANDOM_EVENT_CHANCE,
        )
        is None
    )


def test_evaluate_hidden_objective_met_on_de_escalation():
    scene = _scene(turn=4, escalation_level=4)
    state = _state(nuclear_release_authorized=False)
    assert evaluate_hidden_objective(scene, state) is True


def test_evaluate_hidden_objective_failed_on_nuclear_release():
    scene = _scene(turn=4, escalation_level=4)
    state = _state(nuclear_release_authorized=True)
    assert evaluate_hidden_objective(scene, state) is False


def test_evaluate_hidden_objective_failed_on_high_escalation():
    scene = _scene(turn=4, escalation_level=7)
    state = _state(nuclear_release_authorized=False)
    assert evaluate_hidden_objective(scene, state) is False


def test_apply_turn_extras_injects_random_event_with_mock_rng():
    scene = _scene(escalation_level=5)
    state = _state()
    updated = apply_turn_extras(scene, state, inject_random_event=True, rng=lambda: 0.0)
    assert updated.random_event is not None


def test_apply_turn_extras_records_hidden_objective_success():
    scene = _scene(turn=4, escalation_level=4)
    state = _state()
    updated = apply_turn_extras(scene, state)
    assert updated.hidden_objective_met is True
    assert any("Hidden objective achieved" in factor for factor in updated.decisive_factors)