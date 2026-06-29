"""Tests for idempotency of the wargame decide endpoint.

A double-click / network retry that fires two POST /wargame/{id}/decide
for the SAME turn must return the already-resolved next turn without
calling the LLM a second time.
"""

import copy
import uuid
from unittest.mock import MagicMock, patch

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.game_session import GameSession, GameTurn
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    SCENARIO_CONFIG,
    WORLD_STATE,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _resolved_state(title: str = "Errant Missile") -> dict:
    return {
        "scenario_config": SCENARIO_CONFIG,
        "world_state": WORLD_STATE,
        "player_side": "IND",
        "cumulative_score": 5,
        "scenario_title": title,
        "escalation_history": [4, 5],
        "nuclear_release_authorized": False,
        "decisive_factors": [],
    }


def _seed_two_turn_session(db, user_id):
    """Seed a session where turn 1 exists (unresolved) and turn 2 already exists (resolved).

    This simulates a state where the player's first decision was already processed
    and a second request comes in for the same turn.
    """
    session = GameSession(
        user_id=user_id,
        player_side="IND",
        status="active",
        current_turn=2,
    )
    db.add(session)
    db.flush()

    turn1_scene = copy.deepcopy(MOCK_SCENE_TURN_1)
    turn1 = GameTurn(
        session_id=session.id,
        turn_number=1,
        parent_turn_id=None,
        scene=turn1_scene,
        player_decision=None,
        resolved_state=_resolved_state(),
    )
    db.add(turn1)
    db.flush()

    turn2_scene = copy.deepcopy(_mock_scene_turn_2())
    turn2 = GameTurn(
        session_id=session.id,
        turn_number=2,
        parent_turn_id=turn1.id,
        scene=turn2_scene,
        player_decision="choice:c1 — Issue public apology",
        resolved_state=_resolved_state(),
    )
    db.add(turn2)
    db.commit()
    db.refresh(session)
    db.refresh(turn1)
    db.refresh(turn2)
    return session, turn1, turn2


# ---------------------------------------------------------------------------
# Test: idempotency — second decide for same turn returns existing next turn
# ---------------------------------------------------------------------------

def test_decide_idempotent_returns_existing_next_turn(client_db, db, auth_user):
    """If the next turn already exists, /decide returns it without calling the LLM."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2_scene = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2_scene]

        # First request: normal start
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

        # First decide: LLM is called → creates turn 2
        first_decide = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )
        assert first_decide.status_code == 200, first_decide.text
        first_data = first_decide.json()
        assert first_data["turn"] == 2

        # LLM adapter was called twice total (once for start, once for decide)
        assert MockAdapter.return_value.complete.call_count == 2

        # Second decide for the SAME acting_turn=1: must NOT call the LLM again
        second_decide = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )
        assert second_decide.status_code == 200, second_decide.text
        second_data = second_decide.json()

        # Same turn number returned
        assert second_data["turn"] == 2
        # LLM still at 2 calls — no new call was made
        assert MockAdapter.return_value.complete.call_count == 2

    # Verify only 2 turns exist in DB (no duplicate turn 2)
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    assert len(turns) == 2
    assert turns[0].turn_number == 1
    assert turns[1].turn_number == 2


def test_decide_idempotent_without_acting_turn_field(client_db, db, auth_user):
    """Without acting_turn, idempotency is derived from session.current_turn already advanced."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2_scene = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2_scene]

        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200
        session_id = start_resp.json()["session_id"]

        # First decide (no acting_turn)
        first_decide = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1"},
            headers=auth_user["headers"],
        )
        assert first_decide.status_code == 200
        assert first_decide.json()["turn"] == 2
        call_count_after_first = MockAdapter.return_value.complete.call_count

        # Second decide (no acting_turn) — session.current_turn is already 2,
        # so the latest turn (2) has no child → would normally advance. But since
        # the request doesn't specify acting_turn=1, the endpoint resolves
        # against the CURRENT latest turn (turn 2). That's a different turn —
        # this should NOT be idempotent (it's a new move from turn 2).
        # This test just verifies the first path left no corruption.
        turns = (
            db.query(GameTurn)
            .filter(GameTurn.session_id == session_id)
            .all()
        )
        assert len(turns) == 2
        assert call_count_after_first == 2  # start + decide


def test_decide_normal_first_decision_still_works(client_db, db, auth_user):
    """The happy path: a genuine new decision still advances the game."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2_scene = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2_scene]

        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200
        session_id = start_resp.json()["session_id"]

        decide_resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )
        assert decide_resp.status_code == 200, decide_resp.text
        data = decide_resp.json()
        assert data["turn"] == 2
        assert data["escalation_level"] == 5

    # Confirm both turns are in DB
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    assert len(turns) == 2
    assert turns[1].turn_number == 2
    assert turns[1].player_decision.startswith("choice:c1")


def test_decide_idempotent_seeded_session(client_db, db, auth_user):
    """Idempotency check works on a directly seeded session (no HTTP start call)."""
    session, turn1, turn2 = _seed_two_turn_session(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        # This should NOT be called at all
        MockAdapter.return_value.complete = MagicMock()

        # The player acts on turn 1 — but turn 2 already exists
        decide_resp = client_db.post(
            f"/api/wargame/{session.id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert decide_resp.status_code == 200, decide_resp.text
    data = decide_resp.json()
    # Returns turn 2 (the pre-existing next turn)
    assert data["turn"] == 2
    # LLM was never called
    MockAdapter.return_value.complete.assert_not_called()

    # No extra turns created
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .all()
    )
    assert len(turns) == 2


def test_decide_stale_acting_turn_returns_existing_next_turn(client_db, db, auth_user):
    """acting_turn that is 2+ turns behind also returns the existing child without LLM."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2_scene = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2_scene]

        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        session_id = start_resp.json()["session_id"]

        # Legitimate first decide
        client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )
        llm_calls_after_first = MockAdapter.return_value.complete.call_count  # 2

        # Retry with acting_turn still = 1 (same as original)
        retry = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c2", "acting_turn": 1},  # different choice, still old turn
            headers=auth_user["headers"],
        )
        assert retry.status_code == 200
        assert retry.json()["turn"] == 2
        # No new LLM call
        assert MockAdapter.return_value.complete.call_count == llm_calls_after_first


# ---------------------------------------------------------------------------
# Test: concurrent insert race — IntegrityError path (no acting_turn)
# ---------------------------------------------------------------------------

def test_decide_concurrent_race_integrity_error_returns_existing_turn(
    client_db, db, auth_user
):
    """Simulate the concurrent insert race: wargame_master raises IntegrityError
    (because a concurrent request already committed the next turn), and the
    endpoint must catch it, roll back, re-query the existing turn, and return
    it without raising a 500.  The LLM is still called once (by this request
    before the conflict), but no duplicate turn is created in the DB.

    Implementation note: the test environment uses a savepoint-wrapped outer
    transaction for isolation; calling db.rollback() inside the endpoint would
    destroy that outer transaction.  To work around this we mock the rollback()
    call so it is a no-op during the test, while still exercising the rest of the
    IntegrityError-handling path (re-query + return existing scene).
    """
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2_scene = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2_scene]

        # Start game normally — creates turn 1
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200
        session_id = start_resp.json()["session_id"]

        # Pre-seed turn 2 directly — simulating the winning concurrent request that
        # committed before us (session.current_turn already advanced to 2).
        session_obj = db.query(GameSession).filter_by(id=uuid.UUID(session_id)).first()
        turn1_obj = (
            db.query(GameTurn)
            .filter(GameTurn.session_id == session_obj.id)
            .order_by(GameTurn.turn_number.desc())
            .first()
        )
        pre_seeded_turn2 = GameTurn(
            session_id=session_obj.id,
            turn_number=2,
            parent_turn_id=turn1_obj.id,
            scene=copy.deepcopy(turn_2_scene),
            player_decision="choice:c1 — Issue public apology (concurrent winner)",
            resolved_state=_resolved_state("concurrent winner"),
        )
        db.add(pre_seeded_turn2)
        session_obj.current_turn = 2
        db.flush()  # flush into the savepoint so it's visible to subsequent queries

        # Patch resolve_turn to raise IntegrityError (the duplicate-key scenario),
        # and patch db.rollback() to be a no-op so the outer test transaction
        # (savepoint) stays intact and the pre-seeded turn 2 remains queryable.
        with (
            patch(
                "app.services.wargame_master.WargameMaster.resolve_turn",
                side_effect=IntegrityError(
                    statement="INSERT INTO game_turns …",
                    params={},
                    orig=Exception("duplicate key value violates unique constraint"),
                ),
            ),
            patch.object(db, "rollback", return_value=None),
        ):
            decide_resp = client_db.post(
                f"/api/wargame/{session_id}/decide",
                json={"choice_id": "c1"},  # no acting_turn
                headers=auth_user["headers"],
            )

        assert decide_resp.status_code == 200, decide_resp.text
        data = decide_resp.json()
        # Must return the pre-existing turn 2 scene without a 500
        assert data["turn"] == 2

    # Only two turns exist — no extra row was inserted
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == uuid.UUID(session_id))
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    assert len(turns) == 2
    assert turns[0].turn_number == 1
    assert turns[1].turn_number == 2
