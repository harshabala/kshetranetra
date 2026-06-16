"""Golden-scenario assertions for game-master Scene output (B4.3)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.eval.gm_eval import (
    GmEvalError,
    assert_choices_coherent,
    assert_escalation_plausible,
    assert_nuclear_gate_respected,
    assert_valid_scene_schema,
    evaluate_golden_scene,
)
from app.schemas.wargame import GameStateSnapshot, Scene
from app.services.wargame_mechanics import apply_post_llm_mechanics

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


def _load_fixture(name: str) -> dict:
    return json.loads((FIXTURES_DIR / name).read_text())


class TestGmEvalPureFunctions:
    def test_errant_missile_turn1_passes_golden_assertions(self, errant_missile_turn1):
        scene = evaluate_golden_scene(errant_missile_turn1, expected_turn=1)
        assert scene.escalation_level == 4
        assert len(scene.choices) == 3

    def test_errant_missile_turn2_escalation_plausible_from_turn1(
        self,
        errant_missile_turn1,
        errant_missile_turn2,
    ):
        prior = evaluate_golden_scene(errant_missile_turn1, expected_turn=1)
        scene = evaluate_golden_scene(
            errant_missile_turn2,
            expected_turn=2,
            prior_escalation=prior.escalation_level,
        )
        assert scene.escalation_level == prior.escalation_level + 1

    def test_post_llm_mechanics_preserves_golden_fixture(
        self,
        errant_missile_turn1,
        errant_missile_scenario_config,
        errant_missile_world_state,
    ):
        scene = Scene.model_validate(errant_missile_turn1)
        state = GameStateSnapshot(
            scenario_config=errant_missile_scenario_config,
            world_state=errant_missile_world_state,
            player_side="IND",
        )
        filtered = apply_post_llm_mechanics(scene, state)
        evaluate_golden_scene(
            filtered.model_dump(mode="json"),
            expected_turn=1,
        )

    @pytest.mark.parametrize(
        ("fixture_name", "check", "expected_substring"),
        [
            (
                "invalid_nuclear_early.json",
                assert_nuclear_gate_respected,
                "nuclear choice",
            ),
            (
                "invalid_escalation_jump.json",
                lambda scene: assert_escalation_plausible(
                    scene, prior_escalation=4
                ),
                "escalation jumped",
            ),
            (
                "invalid_choices_duplicate.json",
                assert_choices_coherent,
                "distinct",
            ),
        ],
    )
    def test_invalid_fixtures_fail_expected_checks(
        self,
        fixture_name: str,
        check,
        expected_substring: str,
    ):
        scene = assert_valid_scene_schema(_load_fixture(fixture_name))
        with pytest.raises(GmEvalError) as exc_info:
            check(scene)
        assert expected_substring in str(exc_info.value).lower()

    def test_evaluate_golden_scene_aggregates_violations(self):
        with pytest.raises(GmEvalError):
            evaluate_golden_scene(
                _load_fixture("invalid_nuclear_early.json"),
                expected_turn=1,
            )