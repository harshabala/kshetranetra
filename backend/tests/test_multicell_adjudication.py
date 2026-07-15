from app.schemas.wargame import Scene
from app.services.adjudication import compute_binding_adjudication
from app.services.analyst import build_analyst_debrief
from app.services.red_cell import RedCell, RedPlan
from app.services.wargame_master import WargameMaster
from tests.test_wargame import MOCK_SCENE_TURN_1


def test_bounded_adjudication_is_seed_deterministic_and_clamped():
    first = compute_binding_adjudication(
        seed="session-a:2", force_ratio=1.3, terrain="mountain", logistics=0.7, doctrine=0.6
    )
    second = compute_binding_adjudication(
        seed="session-a:2", force_ratio=1.3, terrain="mountain", logistics=0.7, doctrine=0.6
    )
    assert first == second
    assert -1 <= first.roll <= 1
    assert 0 <= first.success_probability <= 1


def test_red_cell_falls_back_to_a_valid_rule_based_plan_without_llm():
    plan = RedCell().plan(
        actor="RED", objectives=["hold the line"], ladder_level=4,
        allowed_domains={"land", "diplomacy"}, prior_scene=None, seed="fixed",
    )
    assert isinstance(plan, RedPlan)
    assert plan.mlcoa.domain in {"land", "diplomacy"}
    assert plan.mdcoa.domain in {"land", "diplomacy"}


def test_analyst_debrief_uses_persisted_turn_data_and_citations_only():
    debrief = build_analyst_debrief(
        persisted_turns=[{"turn_number": 1, "scene": {"situation": "A patrol clash.", "ladder_state": {"rung": 4}, "trigger": {"citations": [{"key": "source-a", "confidence": "high"}]}}}],
    )
    assert debrief.citations[0].key == "source-a"
    assert "Turn 1" in debrief.summary


def test_multicell_inputs_are_generic_and_keep_authoritative_mechanics():
    scene = Scene.model_validate(MOCK_SCENE_TURN_1 | {"escalation_level": 2})
    config = {
        "actors": [{"id": "BLU"}, {"id": "RED"}],
        "objectives": [{"summary": "secure the crossing"}],
        "geographic_scope": {"terrain": "mountain"},
        "escalation_overlay": {"rungs": [{"level": 2, "allowed_domains": ["land", "diplomacy"]}]},
    }
    inputs = WargameMaster()._multicell_inputs(session_id="s", turn=2, scenario_config=config,
        player_side="BLU", escalation_level=2, prior_scene=scene)
    assert inputs["red_plan"].actor == "RED"
    assert inputs["red_plan"].mlcoa.domain in {"land", "diplomacy"}
    assert inputs["adjudication"] == WargameMaster()._multicell_inputs(session_id="s", turn=2,
        scenario_config=config, player_side="BLU", escalation_level=2, prior_scene=scene)["adjudication"]
