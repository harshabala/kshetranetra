from app.services.outcome_engine import evaluate_forced_outcome
from tests.test_wargame import MOCK_SCENE_TURN_1
from app.schemas.wargame import Scene


def _scene(**updates) -> Scene:
    return Scene.model_validate({**MOCK_SCENE_TURN_1, **updates})


def test_forced_catastrophe_on_mad():
    scene = _scene(escalation_level=9, outcome=None)
    outcome, delta, factors = evaluate_forced_outcome(
        scene, cumulative_score=0, mad_detected=True
    )
    assert outcome == "catastrophe"
    assert delta < 0
    assert factors


def test_no_forced_outcome_when_already_set():
    scene = _scene(outcome="victory")
    outcome, delta, factors = evaluate_forced_outcome(scene, cumulative_score=50)
    assert outcome is None
    assert delta == 0
    assert factors == []


def test_build_aar_summary_mentions_hidden_objective():
    from app.services.outcome_engine import build_aar_summary

    summary = build_aar_summary(
        outcome="victory",
        cumulative_score=12,
        turn_count=6,
        decisive_factors=[],
        player_side="IND",
        hidden_objective_label="De-escalate below level 5 without nuclear release",
        hidden_objective_met=True,
    )
    assert "Hidden objective" in summary
    assert "achieved" in summary