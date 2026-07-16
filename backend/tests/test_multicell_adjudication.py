from app.schemas.wargame import Scene
from app.services.adjudication import apply_binding_adjudication, compute_binding_adjudication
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


def test_red_cell_uses_schema_validated_provider_response_before_fallback():
    class Provider:
        def complete(self, **_kwargs):
            return {
                "actor": "RED",
                "mlcoa": {"summary": "Hold the crossing.", "domain": "land", "risk": "medium"},
                "mdcoa": {"summary": "Signal restraint.", "domain": "diplomacy", "risk": "low"},
                "rationale": "Pack doctrine supports a bounded response.",
            }

    plan = RedCell(adapter=Provider()).plan(
        actor="RED", objectives=["hold the line"], ladder_level=4,
        allowed_domains={"land", "diplomacy"}, prior_scene=None, seed="fixed",
    )
    assert plan.rationale == "Pack doctrine supports a bounded response."


def test_red_cell_repairs_invalid_provider_response_then_falls_back():
    class Provider:
        def __init__(self): self.calls = 0
        def complete(self, **_kwargs):
            self.calls += 1
            return {"not": "a plan"}

    provider = Provider()
    plan = RedCell(adapter=provider).plan(
        actor="RED", objectives=["hold the line"], ladder_level=4,
        allowed_domains={"land"}, prior_scene=None, seed="fixed",
    )
    assert provider.calls == 2
    assert plan.mlcoa.domain == "land"


def test_red_cell_falls_back_when_the_configured_provider_fails_over_or_errors():
    class Provider:
        def complete(self, **_kwargs):
            raise RuntimeError("primary and fallback providers unavailable")

    plan = RedCell(adapter=Provider()).plan(
        actor="RED", objectives=["hold the line"], ladder_level=4,
        allowed_domains={"land"}, prior_scene=None, seed="fixed",
    )
    assert plan.actor == "RED"
    assert "Rule-based fallback" in plan.rationale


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


def test_multicell_mechanics_come_from_pack_data_not_static_defaults():
    scene = Scene.model_validate(MOCK_SCENE_TURN_1 | {"escalation_level": 2})
    config = {
        "actors": [{"id": "BLU"}, {"id": "RED"}],
        "objectives": [{"summary": "secure the crossing"}],
        "geographic_scope": {"terrain": "mountain", "force_ratio": 1.75, "logistics": 0.8},
        "doctrine_match": 0.9,
        "escalation_overlay": {"rungs": [{"level": 2, "allowed_domains": ["land", "diplomacy"]}]},
    }
    inputs = WargameMaster()._multicell_inputs(session_id="s", turn=2, scenario_config=config,
        player_side="BLU", escalation_level=2, prior_scene=scene)
    assert inputs["adjudication"].force_modifier > 0
    assert inputs["adjudication"].logistics_modifier > 0
    assert inputs["adjudication"].doctrine_modifier > 0
    assert inputs["adjudication"].terrain_modifier < 0


def test_binding_adjudication_clears_a_schema_valid_contradictory_white_terminal_claim():
    # White is schema-valid but claims a defeat despite a seeded operational
    # success.  Its score and terminal claim must not become game state.
    white_scene = Scene.model_validate(MOCK_SCENE_TURN_1 | {
        "outcome": "defeat", "score_delta": -99,
        "forces_status": {
            "IND": {"readiness": 0.5, "losses": [], "notable": "White claims collapse"},
            "PAK": {"readiness": 0.5, "losses": [], "notable": "White claims advantage"},
        },
    })
    binding = compute_binding_adjudication(
        seed="mechanics-win", force_ratio=2.0, logistics=1.0, doctrine=1.0,
    )
    assert binding.success_probability > 0.5

    repaired = apply_binding_adjudication(white_scene, binding, player_side="IND")

    assert repaired.outcome is None
    assert repaired.score_delta > 0
    assert repaired.forces_status["IND"].readiness > 0.5
    assert repaired.forces_status["PAK"].readiness < 0.5
    assert "Deterministic adjudication superseded" in repaired.situation


def test_binding_adjudication_clears_same_direction_white_terminal_claims():
    """Only the forced mechanical outcome pipeline may end a curated session."""
    for success_probability, white_outcome in ((0.75, "victory"), (0.25, "defeat")):
        white_scene = Scene.model_validate(MOCK_SCENE_TURN_1 | {
            "outcome": white_outcome,
            "score_delta": 5 if white_outcome == "victory" else -5,
        })
        binding = compute_binding_adjudication(
            seed=f"same-direction-{white_outcome}", force_ratio=1.0,
        ).model_copy(update={"success_probability": success_probability})

        repaired = apply_binding_adjudication(white_scene, binding, player_side="IND")

        assert repaired.outcome is None


def test_binding_adjudication_remains_bounded_across_eight_turns():
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    scores: list[int] = []
    for turn in range(1, 9):
        binding = compute_binding_adjudication(
            seed=f"eight-turn-session:{turn}", force_ratio=1.2,
            terrain="mountain", logistics=0.65, doctrine=0.6,
        )
        # Each White response attempts to invert the deterministic result.
        contradictory = scene.model_copy(update={
            "turn": turn,
            "score_delta": -5 if binding.success_probability >= 0.5 else 5,
            "outcome": "defeat" if binding.success_probability >= 0.5 else "victory",
        })
        scene = apply_binding_adjudication(contradictory, binding, player_side="IND")
        scores.append(scene.score_delta)
        assert -10 <= scene.score_delta <= 10
        assert all(0 <= force.readiness <= 1 for force in scene.forces_status.values())
        assert scene.outcome is None
    assert len(scores) == 8
    assert any(score > 0 for score in scores)
    assert any(score < 0 for score in scores)
