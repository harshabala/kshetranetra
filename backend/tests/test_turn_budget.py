"""Turn budget measurement and enforcement tests (North Star workstream 2).

Measures 10 consecutive turns with the scripted model and verifies that
``settings.turn_time_budget_seconds`` is enforced when exceeded.
"""

import copy
import time
from unittest.mock import patch

from app.config import settings
from tests.test_grounding_retry import ScriptedModel
from tests.test_wargame import MOCK_SCENE_TURN_1, _create_ready_scenario, _mock_scene_turn_2


def _scene_for_turn(turn: int) -> dict:
    scene = copy.deepcopy(_mock_scene_turn_2())
    scene["turn"] = turn
    scene["sim_time"] = f"Day {turn}, 0800 IST"
    scene["situation"] = f"Turn {turn}: Indian and Pakistani forces hold defensive postures."
    scene["score_delta"] = 0
    scene["escalation_level"] = 3
    return scene


def test_ten_consecutive_turns_meet_turn_budget(client_db, db, auth_user):
    """Play 10 consecutive turns with ScriptedModel and verify every turn meets budget."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    snap = dict(scenario.world_state_snapshot)
    snap["_scenario_config"] = {**snap["_scenario_config"], "time_horizon_days": 15}
    scenario.world_state_snapshot = snap
    db.commit()

    scripted_turns = [MOCK_SCENE_TURN_1] + [_scene_for_turn(t) for t in range(2, 11)]
    model = ScriptedModel(scripted_turns)

    turn_durations: list[float] = []
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=model):
        t0 = time.perf_counter()
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        turn_durations.append(time.perf_counter() - t0)
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

        for acting_turn in range(1, 10):
            t_turn = time.perf_counter()
            resp = client_db.post(
                f"/api/wargame/{session_id}/decide",
                json={"choice_id": "c1", "acting_turn": acting_turn},
                headers=auth_user["headers"],
            )
            turn_durations.append(time.perf_counter() - t_turn)
            assert resp.status_code == 200, resp.text
            assert resp.json()["turn"] == acting_turn + 1
            assert resp.json().get("llm_degradation") is None

    assert len(turn_durations) == 10
    assert all(d < settings.turn_time_budget_seconds for d in turn_durations)
    assert max(turn_durations) < 5.0
    avg_s = sum(turn_durations) / len(turn_durations)
    print(
        f"\n10-turn scripted latencies (s): min={min(turn_durations):.4f}, "
        f"avg={avg_s:.4f}, max={max(turn_durations):.4f}, total={sum(turn_durations):.4f}, "
        f"budget={settings.turn_time_budget_seconds}s"
    )


def test_turn_budget_enforced_when_exceeded(client_db, db, auth_user, monkeypatch):
    """A slow model exceeding turn_time_budget_seconds stops retrying and degrades cleanly."""
    monkeypatch.setattr(settings, "turn_time_budget_seconds", 0.2)

    class SlowBadModel(ScriptedModel):
        def complete(self, messages, system_prompt=None, **kw):
            time.sleep(0.25)
            return super().complete(messages, system_prompt, **kw)

    bad = copy.deepcopy(_mock_scene_turn_2())
    bad["forces_status"]["PAK"]["losses"] = ["1 Su-30MKI"]  # ungrounded
    model = SlowBadModel([MOCK_SCENE_TURN_1])

    scenario = _create_ready_scenario(db, auth_user["user_id"])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=model):
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

        model.script = [bad, bad, bad]
        resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resp.status_code == 200, resp.text
    assert resp.json()["llm_degradation"]["degraded"] is True
    assert "time budget" in resp.json()["llm_degradation"]["message"]
    assert len(model.script) == 2  # stopped after 1 call once budget elapsed
