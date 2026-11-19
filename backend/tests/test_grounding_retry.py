"""Reject-and-retry behaviour of the game master client, using a scripted fake model."""

import copy
import json
from pathlib import Path
from unittest.mock import patch

import pytest

from app.services import wargame_llm_client as client_mod
from app.services.grounding import GroundingContext, check_scene_grounding
from app.services.wargame_llm_client import MAX_GENERATION_ATTEMPTS, WargameLLMClient

FIXTURE = Path(__file__).parent / "fixtures" / "grounding" / "errant_missile_turns.json"
PRESETS = Path(__file__).parent.parent / "app" / "seed" / "wargame_presets.json"
CONFIG = next(p for p in json.loads(PRESETS.read_text()) if p["id"] == "errant-missile")["scenario_config"]
RECORDS = {r["id"]: r for r in json.loads(FIXTURE.read_text())["records"]}


class ScriptedModel:
    """Fake adapter: returns or raises the next scripted item per call."""

    model = "scripted-fake"

    def __init__(self, script):
        self.script = list(script)
        self.prompts: list[str] = []

    def complete(self, messages, system_prompt=None, **_):
        self.prompts.append(messages[0]["content"])
        item = self.script.pop(0)
        if isinstance(item, BaseException):
            raise item
        return copy.deepcopy(item)


def _client(script):
    model = ScriptedModel(script)
    with patch.object(client_mod, "create_llm_adapter", return_value=model):
        client = WargameLLMClient()
    return client, model


def _generate(client, record):
    prior = record["prior"]
    return client.generate_scene(
        "system", "user", expected_turn=record["scene"]["turn"],
        scenario_config=CONFIG, world_state={}, prior_scene=prior, player_side="IND",
    )


GOOD = RECORDS["clean-B04"]
BAD = RECORDS["units-06"]  # IND loses a PAK-only tank, same turn position as clean-B04


def test_violation_is_fed_back_and_corrected_scene_is_accepted():
    client, model = _client([BAD["scene"], GOOD["scene"]])
    scene, calls, _ = _generate(client, GOOD)
    assert calls == 2
    assert scene.llm_degradation is None
    assert "al-khalid" in model.prompts[1]
    assert "unit_wrong_side" in model.prompts[1]


def test_persistent_violations_fall_back_to_labelled_degraded_scene():
    client, model = _client([BAD["scene"]] * MAX_GENERATION_ATTEMPTS)
    scene, calls, _ = _generate(client, GOOD)
    assert calls == MAX_GENERATION_ATTEMPTS
    assert scene.llm_degradation is not None and scene.llm_degradation.degraded
    assert "grounding" in scene.llm_degradation.message
    # the ungrounded claim never reaches the player
    assert not any("Al-Khalid" in loss for s in scene.forces_status.values() for loss in s.losses)
    assert scene.choices[0].label == "Try again"
    assert "Re-engage headquarters" in scene.choices[0].description


@pytest.mark.parametrize("record_id", ["clean-B04", "clean-A06", "clean-B01"])
def test_fallback_scene_is_itself_grounded(record_id):
    record = RECORDS[record_id]
    client, _ = _client([BAD["scene"]] * MAX_GENERATION_ATTEMPTS)
    scene, _, _ = _generate(client, record)
    ctx = GroundingContext(scenario_config=CONFIG, prior_scene=record["prior"])
    assert check_scene_grounding(scene, ctx) == []
