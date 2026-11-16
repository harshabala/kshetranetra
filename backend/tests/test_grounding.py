"""Grounding test set: recorded errant-missile turns, half with planted violations."""

import json
from pathlib import Path

import pytest

from app.schemas.wargame import Scene
from app.services.grounding import GroundingContext, check_scene_grounding

FIXTURE = Path(__file__).parent / "fixtures" / "grounding" / "errant_missile_turns.json"
SEED_PRESETS = Path(__file__).parent.parent / "app" / "seed" / "wargame_presets.json"


def _config() -> dict:
    presets = json.loads(SEED_PRESETS.read_text(encoding="utf-8"))
    return next(p for p in presets if p["id"] == "errant-missile")["scenario_config"]


RECORDS = json.loads(FIXTURE.read_text(encoding="utf-8"))["records"]


def _check(record: dict):
    ctx = GroundingContext(scenario_config=_config(), prior_scene=record["prior"])
    return check_scene_grounding(Scene.model_validate(record["scene"]), ctx)


def test_fixture_size_and_split():
    clean = [r for r in RECORDS if r["kind"] == "clean"]
    planted = [r for r in RECORDS if r["kind"] != "clean"]
    assert len(RECORDS) >= 30
    assert len(planted) >= len(RECORDS) // 2 - 2
    assert {r["kind"] for r in planted} == {"units", "geography", "numbers", "escalation"}
    assert len(clean) >= 15


@pytest.mark.parametrize("record", [r for r in RECORDS if r["kind"] == "clean"], ids=lambda r: r["id"])
def test_clean_turn_is_not_rejected(record):
    assert _check(record) == []


@pytest.mark.parametrize("record", [r for r in RECORDS if r["kind"] != "clean"], ids=lambda r: r["id"])
def test_planted_violation_is_caught(record):
    violations = _check(record)
    assert {v.code for v in violations} == set(record["expected"]), [str(v) for v in violations]
    assert all(v.category == record["kind"] for v in violations)
