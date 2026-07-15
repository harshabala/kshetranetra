import pytest

from app.schemas.wargame import Choice, GameStateSnapshot, Scene
from app.services.wargame_mechanics import (
    apply_post_llm_mechanics,
    filter_nuclear_choices,
    init_session_state,
    validate_player_order_constraints,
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


def test_curated_constraints_filter_llm_choices_outside_pack_domains_and_capabilities():
    scene = _scene(
        active_domains=["land", "space"],
        choices=[
            Choice(id="land", label="Reinforce patrols", domain="land", risk="low", description="Move reserves."),
            Choice(id="space", label="Blind satellite", domain="space", risk="high", description="Use an anti-satellite attack."),
        ],
    )
    state = GameStateSnapshot(
        scenario_config={"scenario_pack": {"slug": "test", "version": 1}, "scenario_pack_constraints": {
            "permitted_domains": ["land", "diplomacy"],
            "capability_limits": [{"id": "no-orbital", "description": "No orbital attacks.", "prohibited_terms": ["anti-satellite"]}],
        }},
        world_state={}, player_side="IND",
    )

    filtered = apply_post_llm_mechanics(scene, state)

    assert filtered.active_domains == ["land"]
    assert [choice.id for choice in filtered.choices] == ["land"]


def test_curated_rung_domains_remove_choices_and_panels_not_allowed_at_current_level():
    scene = _scene(
        escalation_level=2,
        active_domains=["land", "air", "diplomacy"],
        choices=[
            Choice(id="land", label="Reinforce patrols", domain="land", risk="low", description="Move reserves."),
            Choice(id="air", label="Scramble fighters", domain="air", risk="medium", description="Defend airspace."),
        ],
    )
    state = GameStateSnapshot(
        scenario_config={
            "scenario_pack": {"slug": "test", "version": 1},
            "scenario_pack_constraints": {
                "permitted_domains": ["land", "air", "diplomacy"],
                "capability_limits": [],
            },
            "escalation_overlay": {
                "rungs": [
                    {"level": 1, "allowed_domains": ["land", "diplomacy"]},
                    {"level": 2, "allowed_domains": ["land"]},
                ],
            },
        },
        world_state={}, player_side="IND",
    )

    filtered = apply_post_llm_mechanics(scene, state)

    assert filtered.active_domains == ["land"]
    assert [choice.id for choice in filtered.choices] == ["land"]


def test_curated_constraints_reject_unsupported_freetext_before_resolution():
    config = {"scenario_pack": {"slug": "test", "version": 1}, "scenario_pack_constraints": {
        "permitted_domains": ["land"],
        "capability_limits": [{"id": "no-orbital", "description": "No orbital attacks.", "prohibited_terms": ["anti-satellite"]}],
    }}

    with pytest.raises(ValueError, match="not supported by this curated scenario"):
        validate_player_order_constraints("Launch an anti-satellite attack", config)


def test_curated_freetext_rejects_ambiguous_orders_when_rung_domains_are_enforced():
    config = {
        "scenario_pack": {"slug": "test", "version": 1},
        "scenario_pack_constraints": {"permitted_domains": ["land", "air"], "capability_limits": []},
        "escalation_overlay": {"rungs": [{"level": 2, "allowed_domains": ["land"]}]},
    }

    with pytest.raises(ValueError, match="cannot be assigned to an allowed domain"):
        validate_player_order_constraints("Respond firmly", config, escalation_level=2)


def test_legacy_freetext_remains_compatible_without_curated_domain_boundaries():
    validate_player_order_constraints("Conduct an air strike", {}, escalation_level=2)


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
