import copy
import uuid
from unittest.mock import patch

from sqlalchemy import inspect

from app.models.game_session import GameSession, GameTurn
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    SCENARIO_CONFIG,
    WORLD_STATE,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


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


def _seed_session_with_turns(db, user_id, *, turn_count: int = 2) -> tuple[GameSession, list[GameTurn]]:
    session = GameSession(
        user_id=user_id,
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=turn_count,
        title="Errant Missile",
    )
    db.add(session)
    db.flush()

    turns: list[GameTurn] = []
    for number in range(1, turn_count + 1):
        scene = copy.deepcopy(MOCK_SCENE_TURN_1 if number == 1 else _mock_scene_turn_2())
        scene["turn"] = number
        turn = GameTurn(
            session_id=session.id,
            turn_number=number,
            parent_turn_id=turns[-1].id if turns else None,
            scene=scene,
            player_decision=f"choice:c1" if number > 1 else None,
            resolved_state=_resolved_state(),
        )
        db.add(turn)
        db.flush()
        turns.append(turn)

    db.commit()
    db.refresh(session)
    return session, turns


def test_game_session_outcome_model_fields():
    columns = {column.name: column for column in inspect(GameSession).columns}
    assert "outcome" in columns
    assert "final_score" in columns
    assert columns["outcome"].nullable is True
    assert columns["final_score"].nullable is True
    assert str(columns["outcome"].type) == "VARCHAR(20)"


def test_list_wargame_sessions(client_db, db, auth_user):
    _seed_session_with_turns(db, auth_user["user_id"])

    response = client_db.get(
        "/api/wargame/sessions",
        headers=auth_user["headers"],
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert len(data["sessions"]) == 1
    summary = data["sessions"][0]
    assert summary["player_side"] == "IND"
    assert summary["title"] == "Errant Missile"
    assert summary["scenario_title"] == "Errant Missile"
    assert summary["current_turn"] == 2


def test_list_wargame_sessions_preserves_tutorial_flag(client_db, db, auth_user):
    session, _ = _seed_session_with_turns(db, auth_user["user_id"])
    session.is_tutorial = True
    db.commit()

    response = client_db.get(
        "/api/wargame/sessions",
        headers=auth_user["headers"],
    )

    assert response.status_code == 200, response.text
    assert response.json()["sessions"][0]["is_tutorial"] is True


def test_branch_wargame_session(client_db, db, auth_user):
    session, turns = _seed_session_with_turns(db, auth_user["user_id"], turn_count=2)
    branch_turn = turns[0]

    response = client_db.post(
        f"/api/wargame/{session.id}/branch",
        json={"turn_id": str(branch_turn.id)},
        headers=auth_user["headers"],
    )
    assert response.status_code == 200, response.text
    branch_data = response.json()
    branch_id = branch_data["session_id"]
    assert branch_data["session"]["parent_session_id"] == str(session.id)
    assert branch_data["session"]["branch_from_turn_id"] == str(branch_turn.id)
    assert branch_data["session"]["status"] == "active"
    assert branch_data["session"]["current_turn"] == 1

    turns_resp = client_db.get(
        f"/api/wargame/{branch_id}/turns",
        headers=auth_user["headers"],
    )
    branch_turns = turns_resp.json()["turns"]
    assert len(branch_turns) == 1
    assert branch_turns[0]["scene"]["outcome"] is None

    list_resp = client_db.get(
        "/api/wargame/sessions",
        headers=auth_user["headers"],
    )
    assert len(list_resp.json()["sessions"]) == 2


def test_share_wargame_session(client_db, db, auth_user):
    session, _ = _seed_session_with_turns(db, auth_user["user_id"], turn_count=1)

    share_resp = client_db.post(
        f"/api/wargame/{session.id}/share",
        headers=auth_user["headers"],
    )
    assert share_resp.status_code == 200, share_resp.text
    share_url = share_resp.json()["share_url"]
    assert share_url.startswith("/shared/wargame/")
    token = share_url.rsplit("/", 1)[-1]

    shared_resp = client_db.get(f"/api/shared/wargame/{token}")
    assert shared_resp.status_code == 200, shared_resp.text
    shared = shared_resp.json()
    assert shared["player_side"] == "IND"
    assert len(shared["turns"]) == 1
    assert shared["turns"][0]["turn_number"] == 1

    repeat_share = client_db.post(
        f"/api/wargame/{session.id}/share",
        headers=auth_user["headers"],
    )
    assert repeat_share.json()["share_url"] == share_url


def test_wargame_branch_ownership(client_db, db, auth_user):
    session, turns = _seed_session_with_turns(db, auth_user["user_id"], turn_count=1)

    other = client_db.post(
        "/api/auth/register",
        json={
            "email": f"other-{uuid.uuid4().hex[:8]}@example.com",
            "password": "testpassword123",
            "accept_terms": True,
        },
    ).json()
    from tests.conftest import auth_headers_for_token

    other_headers = auth_headers_for_token(other["access_token"])

    forbidden = client_db.post(
        f"/api/wargame/{session.id}/branch",
        json={"turn_id": str(turns[0].id)},
        headers=other_headers,
    )
    assert forbidden.status_code == 403


def test_start_and_decide_sets_lineage_fields(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2 = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2]
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
    assert start_resp.status_code == 200
    session = start_resp.json()["session"]
    assert session["parent_session_id"] is None
    assert session["share_token"] is None
