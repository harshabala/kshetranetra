from unittest.mock import patch

from app.database import SessionLocal
from app.models.game_session import GameSession, GameTurn
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    SCENARIO_CONFIG,
    WORLD_STATE,
    _create_ready_scenario,
    _mock_scene_turn_2,
)
from app.services.job_queue import JobQueueUnavailable


def _ws_url(session_id: str, auth_user: dict) -> str:
    import asyncio

    from app.services import ws_tickets

    ticket = asyncio.run(ws_tickets.issue(str(auth_user["user_id"]), 0))
    return f"/ws/wargame/{session_id}?ticket={ticket}"


def _seed_active_session(db, user_id):
    session = GameSession(
        user_id=user_id,
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=1,
    )
    db.add(session)
    db.flush()

    resolved_state = {
        "scenario_config": SCENARIO_CONFIG,
        "world_state": WORLD_STATE,
        "player_side": "IND",
        "scenario_title": "Test scenario",
        "cumulative_score": 0,
        "nuclear_release_authorized": False,
    }
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            parent_turn_id=None,
            scene=MOCK_SCENE_TURN_1,
            player_decision=None,
            resolved_state=resolved_state,
        )
    )
    db.commit()
    db.refresh(session)
    return session


def test_wargame_ws_decide_returns_turn_ready(db, auth_user, client_db):
    """Connect WS with JWT, send decide, receive resolving + turn_ready."""
    session = _seed_active_session(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = _mock_scene_turn_2()

        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1"})

            resolving = ws.receive_json()
            assert resolving["type"] == "resolving"
            assert resolving["phase"] == "adjudicating"

            turn_ready = None
            while turn_ready is None:
                msg = ws.receive_json()
                if msg["type"] == "turn_ready":
                    turn_ready = msg
                else:
                    assert msg["type"] == "resolving"
            assert turn_ready["scene"]["turn"] == 2
            assert turn_ready["scene"]["escalation_level"] == 5


def test_wargame_ws_queue_failure_rolls_back_turn_and_usage(db, auth_user, client_db):
    session = _seed_active_session(db, auth_user["user_id"])

    with (
        patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter,
        patch(
            "app.ws.wargame_ws.enqueue_scene_images",
            side_effect=JobQueueUnavailable("RQ queue unavailable"),
        ),
    ):
        MockAdapter.return_value.complete.return_value = _mock_scene_turn_2()
        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1"})
            assert ws.receive_json()["type"] == "resolving"
            error = ws.receive_json()
            while error["type"] == "resolving":
                error = ws.receive_json()

    assert error["type"] == "error"
    assert error["error_kind"] == "queue_unavailable"
    assert "not scheduled" in error["message"]
    verification_db = SessionLocal()
    try:
        assert (
            verification_db.query(GameTurn)
            .filter(GameTurn.session_id == session.id, GameTurn.turn_number == 2)
            .count()
            == 0
        )
    finally:
        verification_db.close()


def test_wargame_ws_requires_auth(client_db, db, auth_user):
    session = _seed_active_session(db, auth_user["user_id"])

    with client_db.websocket_connect(f"/ws/wargame/{session.id}") as ws:
        msg = ws.receive_json()
        assert msg["type"] == "error"
        assert "Authentication" in msg["message"]


def test_wargame_ws_start_via_api_then_decide(db, auth_user, client_db):
    """End-to-end: start wargame via REST, decide via WebSocket."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
    assert start_resp.status_code == 200
    session_id = start_resp.json()["session_id"]

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = _mock_scene_turn_2()

        with client_db.websocket_connect(_ws_url(session_id, auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1"})

            assert ws.receive_json()["phase"] == "adjudicating"
            turn_ready = None
            while turn_ready is None:
                msg = ws.receive_json()
                if msg["type"] == "turn_ready":
                    turn_ready = msg
                else:
                    assert msg["type"] == "resolving"
            assert turn_ready["scene"]["turn"] == 2


def _receive_until_terminal(ws) -> dict:
    msg = ws.receive_json()
    while msg["type"] == "resolving":
        msg = ws.receive_json()
    return msg


def test_wargame_ws_honours_acting_turn_idempotency(db, auth_user, client_db):
    """A WS retry for an already-resolved turn must not advance the war again."""
    session = _seed_active_session(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = _mock_scene_turn_2()
        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1", "acting_turn": 1})
            first = _receive_until_terminal(ws)
        assert first["type"] == "turn_ready"
        assert first["scene"]["turn"] == 2
        calls_after_first = MockAdapter.return_value.complete.call_count

        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1", "acting_turn": 1})
            retry = _receive_until_terminal(ws)

    assert retry["type"] == "turn_ready"
    assert retry["scene"]["turn"] == 2
    assert MockAdapter.return_value.complete.call_count == calls_after_first
    turns = db.query(GameTurn).filter(GameTurn.session_id == session.id).count()
    assert turns == 2


def test_wargame_ws_rejects_oversized_freetext(db, auth_user, client_db):
    session = _seed_active_session(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "freetext": "x" * 5000})
            error = ws.receive_json()

    assert error["type"] == "error"
    assert error["message"] == "Invalid decide payload"
    MockAdapter.return_value.complete.assert_not_called()


def test_wargame_ws_llm_failure_leaves_no_turn_or_charge(db, auth_user, client_db):
    from app.services.usage_limits import UsageKind, current_count

    session = _seed_active_session(db, auth_user["user_id"])
    before = current_count(db, auth_user["user_id"], UsageKind.LLM_TURN)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = RuntimeError("LLM provider exploded")
        with client_db.websocket_connect(_ws_url(str(session.id), auth_user)) as ws:
            ws.send_json({"action": "decide", "choice_id": "c1", "acting_turn": 1})
            error = _receive_until_terminal(ws)

    assert error["type"] == "error"
    assert error["recoverable"] is True
    assert (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id, GameTurn.turn_number == 2)
        .count()
        == 0
    )
    assert current_count(db, auth_user["user_id"], UsageKind.LLM_TURN) == before
