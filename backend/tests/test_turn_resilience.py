"""A model failure, timeout or malformed reply mid-turn must not lose or corrupt the game.

Uses a scripted fake model; no network, no keys.
"""

import copy
import time
from unittest.mock import patch

import pytest

from app.config import settings
from app.models.game_session import GameSession, GameTurn
from app.services.usage_limits import UsageKind, current_count
from tests.test_grounding_retry import ScriptedModel
from tests.test_wargame import MOCK_SCENE_TURN_1, _create_ready_scenario, _mock_scene_turn_2


def _start(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    resp = client_db.post(
        "/api/wargame/start",
        json={"scenario_id": str(scenario.id), "player_side": "IND"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["session_id"]


def _decide(client_db, auth_user, session_id, **extra):
    return client_db.post(
        f"/api/wargame/{session_id}/decide",
        json={"choice_id": "c1", "acting_turn": 1, **extra},
        headers=auth_user["headers"],
    )


def _state(db, session_id):
    db.expire_all()
    session = db.query(GameSession).filter_by(id=session_id).one()
    turns = db.query(GameTurn).filter_by(session_id=session_id).count()
    return session.current_turn, session.status, turns


@pytest.fixture
def model():
    """Scripted fake model patched in for the whole test (all requests share it)."""
    fake = ScriptedModel([MOCK_SCENE_TURN_1])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=fake):
        yield fake


def _play(client_db, db, auth_user, model, failures, *, expect_status):
    """Start a game, run one decide with ``failures`` scripted, check the status."""
    session_id = _start(client_db, db, auth_user)
    before_usage = current_count(db, auth_user["user_id"], UsageKind.LLM_TURN)
    model.script = list(failures)
    resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == expect_status, resp.text
    return model, session_id, before_usage, resp


@pytest.mark.parametrize(
    "failure,expected_text",
    [
        (RuntimeError("LLM request failed: provider down"), None),
        (TimeoutError("LLM request timed out after 120s"), "timed out"),
    ],
    ids=["provider-error", "timeout"],
)
def test_model_failure_mid_turn_leaves_session_intact_and_retry_works(
    client_db, db, auth_user, model, failure, expected_text
):
    model, session_id, usage_before, resp = _play(
        client_db, db, auth_user, model, [failure, failure], expect_status=502
    )
    if expected_text:
        assert expected_text in resp.json()["detail"].lower()
    # nothing lost, nothing half-written, no turn charged
    assert _state(db, session_id) == (1, "active", 1)
    assert current_count(db, auth_user["user_id"], UsageKind.LLM_TURN) == usage_before
    # the game still loads and the same order can be retried
    detail = client_db.get(f"/api/wargame/{session_id}", headers=auth_user["headers"])
    assert detail.status_code == 200 and detail.json()["current_turn"]["turn"] == 1
    model.script = [_mock_scene_turn_2()]
    retry = _decide(client_db, auth_user, session_id)
    assert retry.status_code == 200, retry.text
    assert retry.json()["turn"] == 2
    assert _state(db, session_id) == (2, "active", 2)
    assert current_count(db, auth_user["user_id"], UsageKind.LLM_TURN) == usage_before + 1


def test_single_transient_failure_is_retried_automatically(client_db, db, auth_user, model):
    _, session_id, _, resp = _play(
        client_db, db, auth_user, model,
        [TimeoutError("blip"), _mock_scene_turn_2()], expect_status=200,
    )
    assert resp.json()["turn"] == 2
    assert resp.json().get("llm_degradation") is None
    assert _state(db, session_id) == (2, "active", 2)


def test_malformed_reply_gets_one_repair_then_succeeds(client_db, db, auth_user, model):
    bad = copy.deepcopy(_mock_scene_turn_2())
    del bad["situation"]
    model, session_id, _, resp = _play(
        client_db, db, auth_user, model, [bad, _mock_scene_turn_2()], expect_status=200
    )
    assert resp.json()["turn"] == 2 and resp.json().get("llm_degradation") is None
    assert "PREVIOUS OUTPUT WAS INVALID" in model.prompts[-1]


def test_persistently_malformed_reply_yields_labelled_holding_turn_and_game_continues(
    client_db, db, auth_user, model
):
    model, session_id, _, resp = _play(
        client_db, db, auth_user, model, [{"nonsense": True}, ValueError("not json")], expect_status=200
    )
    body = resp.json()
    assert body["turn"] == 2
    assert body["llm_degradation"]["degraded"] is True
    assert _state(db, session_id) == (2, "active", 2)
    # the holding turn offers choices, so play continues normally
    model.script = [{**_mock_scene_turn_2(), "turn": 3, "sim_time": "Day 1, 0900"}]
    nxt = client_db.post(
        f"/api/wargame/{session_id}/decide",
        json={"choice_id": body["choices"][0]["id"], "acting_turn": 2},
        headers=auth_user["headers"],
    )
    assert nxt.status_code == 200, nxt.text
    assert nxt.json()["turn"] == 3


def test_failure_after_the_model_replied_rolls_back_cleanly(client_db, db, auth_user, model):
    session_id = _start(client_db, db, auth_user)
    model.script = [_mock_scene_turn_2()]
    with patch(
        "app.services.wargame_master.process_player_decision",
        side_effect=RuntimeError("mechanics exploded"),
    ):
        resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == 502
    assert _state(db, session_id) == (1, "active", 1)
    model.script = [_mock_scene_turn_2()]
    assert _decide(client_db, auth_user, session_id).status_code == 200
    assert _state(db, session_id) == (2, "active", 2)


def test_stream_endpoint_reports_error_event_and_keeps_game(client_db, db, auth_user, model):
    session_id = _start(client_db, db, auth_user)
    model.script = [TimeoutError("slow"), TimeoutError("slow")]
    resp = client_db.post(
        f"/api/wargame/{session_id}/decide/stream",
        json={"choice_id": "c1", "acting_turn": 1},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    assert "event: error" in resp.text and "event: complete" not in resp.text
    assert "event: phase" in resp.text  # progress was shown before the failure
    assert _state(db, session_id) == (1, "active", 1)


def test_time_budget_stops_feedback_retries_and_returns_degraded_turn(
    client_db, db, auth_user, monkeypatch
):
    monkeypatch.setattr(settings, "turn_time_budget_seconds", 1.0)

    class SlowBad(ScriptedModel):
        def complete(self, messages, system_prompt=None, **kw):
            time.sleep(1.1)
            return super().complete(messages, system_prompt, **kw)

    bad = copy.deepcopy(_mock_scene_turn_2())
    bad["forces_status"]["PAK"]["losses"] = ["1 Su-30MKI"]  # ungrounded
    model = SlowBad([MOCK_SCENE_TURN_1])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=model):
        session_id = _start(client_db, db, auth_user)
        model.script = [bad, bad, bad]
        resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == 200
    assert resp.json()["llm_degradation"]["degraded"] is True
    assert "time budget" in resp.json()["llm_degradation"]["message"]
    assert len(model.script) == 2  # only one call was spent
    assert _state(db, session_id) == (2, "active", 2)


def test_images_are_queued_not_awaited_during_turn_resolution(client_db, db, auth_user, model):
    session_id = _start(client_db, db, auth_user)
    model.script = [_mock_scene_turn_2()]
    with patch("app.routers.wargame.enqueue_scene_images", return_value="queued") as enqueue, patch(
        "app.services.image_gen.generate_scene_images", side_effect=AssertionError("ran inline")
    ):
        resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == 200, resp.text
    enqueue.assert_called_once()
    assert enqueue.call_args.args[1].turn == 2


def _litellm_reply(payload):
    """Build a minimal litellm completion response object."""
    import json as _json
    from types import SimpleNamespace

    content = _json.dumps(payload) if isinstance(payload, dict) else payload
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=content))],
        usage=SimpleNamespace(total_tokens=42),
    )


def test_litellm_timeout_recovers_without_dead_turn(client_db, db, auth_user):
    """Injecting a timeout at litellm.completion recovers on retry without a dead turn."""
    import litellm
    from app.services.llm_adapter import LLMAdapter

    adapter = LLMAdapter(provider="openai", model="gpt-4o-mini", api_key="test-key")
    responses = iter([
        _litellm_reply(MOCK_SCENE_TURN_1),
        litellm.exceptions.Timeout(
            message="model timed out", model="gpt-4o-mini", llm_provider="openai"
        ),
        _litellm_reply(_mock_scene_turn_2()),
    ])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=adapter), patch(
        "app.services.llm_adapter.litellm.completion", side_effect=lambda **_: next(responses)
    ):
        session_id = _start(client_db, db, auth_user)
        resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == 200, resp.text
    assert resp.json()["turn"] == 2
    assert _state(db, session_id) == (2, "active", 2)


def test_litellm_empty_reply_recovers_without_dead_turn(client_db, db, auth_user):
    """Injecting empty replies (None / '' / []) at litellm.completion recovers via holding turn."""
    from types import SimpleNamespace
    from app.services.llm_adapter import LLMAdapter

    adapter = LLMAdapter(provider="openai", model="gpt-4o-mini", api_key="test-key")
    responses = iter([
        _litellm_reply(MOCK_SCENE_TURN_1),
        _litellm_reply(None),
        SimpleNamespace(choices=[], usage=SimpleNamespace(total_tokens=0)),
        _litellm_reply({**_mock_scene_turn_2(), "turn": 3, "sim_time": "Day 1, 0900"}),
    ])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=adapter), patch(
        "app.services.llm_adapter.litellm.completion", side_effect=lambda **_: next(responses)
    ):
        session_id = _start(client_db, db, auth_user)
        resp = _decide(client_db, auth_user, session_id)
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert body["turn"] == 2
        assert body["llm_degradation"]["degraded"] is True
        assert _state(db, session_id) == (2, "active", 2)

        nxt = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": body["choices"][0]["id"], "acting_turn": 2},
            headers=auth_user["headers"],
        )
        assert nxt.status_code == 200, nxt.text
        assert nxt.json()["turn"] == 3


def test_litellm_malformed_json_recovers_without_dead_turn(client_db, db, auth_user):
    """Injecting malformed JSON at litellm.completion repairs or yields holding turn."""
    from app.services.llm_adapter import LLMAdapter

    adapter = LLMAdapter(provider="openai", model="gpt-4o-mini", api_key="test-key")
    responses = iter([
        _litellm_reply(MOCK_SCENE_TURN_1),
        _litellm_reply("{not valid json"),
        _litellm_reply(_mock_scene_turn_2()),
    ])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=adapter), patch(
        "app.services.llm_adapter.litellm.completion", side_effect=lambda **_: next(responses)
    ):
        session_id = _start(client_db, db, auth_user)
        resp = _decide(client_db, auth_user, session_id)
    assert resp.status_code == 200, resp.text
    assert resp.json()["turn"] == 2
    assert resp.json().get("llm_degradation") is None
    assert _state(db, session_id) == (2, "active", 2)

