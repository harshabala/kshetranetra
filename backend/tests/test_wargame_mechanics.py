import pytest

from app.schemas.wargame import Choice, GameStateSnapshot, Scene
from app.services.wargame_mechanics import (
    apply_post_llm_mechanics,
    filter_nuclear_choices,
    init_session_state,
)
from tests.test_wargame import MOCK_SCENE_TURN_1, SCENARIO_CONFIG, WORLD_STATE


def _scene(**updates) -> Scene:
    payload = {**MOCK_SCENE_TURN_1, **updates}
    return Scene.model_validate(payload)


def test_filter_nuclear_choices_below_threshold():
    scene = _scene(
        escalation_level=5,
        choices=[
            *MOCK_SCENE_TURN_1["choices"],
            {
                "id": "cn",
                "label": "Authorize tactical nuclear strike",
                "domain": "nuclear",
                "risk": "high",
                "description": "Cross the nuclear threshold.",
            },
        ],
    )
    filtered = filter_nuclear_choices(scene)
    assert all(str(c.domain).lower() != "nuclear" for c in filtered.choices)


def test_filter_nuclear_choices_unlocked_at_threshold():
    scene = _scene(
        escalation_level=7,
        choices=[
            *MOCK_SCENE_TURN_1["choices"],
            {
                "id": "cn",
                "label": "Authorize tactical nuclear strike",
                "domain": "nuclear",
                "risk": "high",
                "description": "Cross the nuclear threshold.",
            },
        ],
    )
    filtered = filter_nuclear_choices(scene)
    assert any(str(c.domain).lower() == "nuclear" for c in filtered.choices)


def test_init_session_state_tracks_escalation():
    scene = _scene()
    state = init_session_state(
        scene,
        scenario_config=SCENARIO_CONFIG,
        world_state=WORLD_STATE,
        player_side="IND",
        scenario_title="Errant missile",
    )
    assert state.escalation_history == [4]
    assert state.nuclear_release_authorized is False


def test_apply_post_llm_mechanics_filters_choices():
    scene = _scene(
        escalation_level=4,
        choices=[
            Choice(
                id="cn",
                label="Nuclear option",
                domain="nuclear",
                risk="high",
                description="test",
            )
        ],
    )
    state = GameStateSnapshot(
        scenario_config={},
        world_state={},
        player_side="IND",
    )
    result = apply_post_llm_mechanics(scene, state)
    assert result.choices == []


def test_curated_ladder_controls_nuclear_choice_gate():
    scene = _scene(
        escalation_level=5,
        choices=[
            Choice(
                id="cn",
                label="Nuclear option",
                domain="nuclear",
                risk="high",
                description="test",
            )
        ],
    )
    state = GameStateSnapshot(
        scenario_config={"escalation_overlay": {"nuclear_threshold": 5}},
        world_state={},
        player_side="IND",
    )

    assert apply_post_llm_mechanics(scene, state).choices == scene.choices


def test_freetext_nuclear_requires_roe_gate(db):
    from app.services.wargame_mechanics import process_player_decision

    prior = _scene(escalation_level=8)
    next_scene = _scene(escalation_level=9)
    state = GameStateSnapshot(
        scenario_config={},
        world_state={},
        player_side="IND",
    )
    with pytest.raises(ValueError, match="Nuclear release authority"):
        process_player_decision(
            db,
            scene=next_scene,
            prior_scene=prior,
            choice=None,
            state=state,
            freetext="Launch tactical nuclear strike on command centers",
        )
