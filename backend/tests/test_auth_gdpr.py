import copy
import json
import uuid
from uuid import UUID

from app.models.annotation import MapAnnotation
from app.models.batch_run import BatchRun
from app.models.chat import ChatMessage, UserNote
from app.models.game_session import GameSession, GameTurn, WargameLearningCheck
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.services.auth_service import AuthService
from tests.test_wargame import MOCK_SCENE_TURN_1


def _seed_user_data(db, user_id: UUID) -> dict:
    scenario = Scenario(
        prompt_text="GDPR export scenario",
        status="complete",
        user_id=user_id,
        world_state_snapshot={"actors": ["IND", "CHN"]},
    )
    db.add(scenario)
    db.flush()

    run = SimulationRun(
        scenario_id=scenario.id,
        run_number=1,
        total_steps=1,
        outcome_summary={"tension_level": 70},
        share_token="sharetoken01",
    )
    db.add(run)
    db.flush()

    db.add(
        SimulationEvent(
            run_id=run.id,
            step_number=1,
            event_type="diplomatic",
            description="Border talks stall",
            sim_time="Day 1",
        )
    )
    db.add(
        ChatMessage(
            run_id=run.id,
            role="user",
            content="What is the escalation risk?",
            triggered_fork=False,
        )
    )
    db.add(
        UserNote(
            scenario_id=scenario.id,
            run_id=run.id,
            step_number=1,
            content="Analyst note for export",
        )
    )
    db.add(
        MapAnnotation(
            run_id=run.id,
            latitude=28.6,
            longitude=77.2,
            title="Hotspot",
            content="Observation point",
        )
    )

    session = GameSession(
        user_id=user_id,
        scenario_id=scenario.id,
        player_side="IND",
        status="active",
        current_turn=1,
        title="GDPR wargame",
        share_token="wargameshare1",
    )
    db.add(session)
    db.flush()

    scene = copy.deepcopy(MOCK_SCENE_TURN_1)
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=1,
            scene=scene,
            player_decision=None,
            resolved_state={"scenario_title": "GDPR wargame"},
        )
    )
    db.add(
        WargameLearningCheck(
            session_id=session.id,
            selected_answer_id="verify-and-communicate",
            is_correct=True,
            reflection="I would verify before escalating.",
            scenario_pack_slug="errant-missile",
            scenario_pack_version=1,
        )
    )

    db.add(
        BatchRun(
            scenario_id=scenario.id,
            user_id=user_id,
            run_count=3,
            status="complete",
            child_run_ids=[str(run.id)],
            summary={"completed": 1},
        )
    )
    db.commit()

    return {
        "scenario_id": scenario.id,
        "run_id": run.id,
        "session_id": session.id,
    }


def test_export_requires_auth(client):
    response = client.get("/api/auth/export")
    assert response.status_code == 401


def test_export_returns_user_data(client_db, db, auth_user):
    seeded = _seed_user_data(db, auth_user["user_id"])

    response = client_db.get("/api/auth/export", headers=auth_user["headers"])
    assert response.status_code == 200, response.text
    assert "attachment" in response.headers.get("content-disposition", "")

    payload = response.json()
    assert payload["export_version"] == "1.0"
    assert payload["profile"]["email"].endswith("@example.com")
    assert payload["profile"]["id"] == str(auth_user["user_id"])
    assert "hashed_password" not in payload["profile"]

    assert len(payload["scenarios"]) == 1
    assert payload["scenarios"][0]["id"] == str(seeded["scenario_id"])
    assert payload["scenarios"][0]["prompt_text"] == "GDPR export scenario"

    assert len(payload["simulation_runs"]) == 1
    assert payload["simulation_runs"][0]["share_token"] == "sharetoken01"
    assert len(payload["simulation_events"]) == 1
    assert len(payload["chat_messages"]) == 1
    assert len(payload["user_notes"]) == 1
    assert len(payload["game_sessions"]) == 1
    assert payload["game_sessions"][0]["share_token"] == "wargameshare1"
    assert len(payload["game_turns"]) == 1
    assert len(payload["wargame_learning_checks"]) == 1
    assert len(payload["batch_runs"]) == 1


def test_export_redacts_learning_answer_key_and_includes_learner_submission(
    client_db, db, auth_user
):
    seeded = _seed_user_data(db, auth_user["user_id"])
    session = db.get(GameSession, seeded["session_id"])
    turn = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .one()
    )
    turn.resolved_state = {
        "scenario_config": {
            "scenario_pack": {"slug": "errant-missile", "version": 1},
            "trigger_event": "An accidental cross-border missile launch",
            "gameplay": {
                "visible_rule": "Bounded escalation",
                "_server_rule": "NESTED_SERVER_ONLY_METADATA",
            },
            "learning_check": {
                "correct_answer_id": "TOP_LEVEL_SERVER_ONLY_ANSWER",
                "answers": [{"feedback": "TOP_LEVEL_SERVER_ONLY_FEEDBACK"}],
            },
            "_scenario_pack_metadata_snapshot": {
                "metadata": {
                    "learning_check": {
                        "correct_answer_id": "SERVER_ONLY_ANSWER",
                        "takeaway": "SERVER_ONLY_TAKEAWAY",
                    }
                }
            },
        },
        "world_state": {"phase": "opening"},
        "player_side": "IND",
    }
    db.commit()

    response = client_db.get("/api/auth/export", headers=auth_user["headers"])

    assert response.status_code == 200, response.text
    payload = response.json()
    exported_state = payload["game_turns"][0]["resolved_state"]
    assert exported_state["world_state"] == {"phase": "opening"}
    assert exported_state["scenario_config"]["trigger_event"] == (
        "An accidental cross-border missile launch"
    )
    assert exported_state["scenario_config"]["gameplay"] == {
        "visible_rule": "Bounded escalation"
    }
    assert "_scenario_pack_metadata_snapshot" not in exported_state["scenario_config"]
    assert "learning_check" not in exported_state["scenario_config"]
    assert "SERVER_ONLY_ANSWER" not in response.text
    assert "SERVER_ONLY_TAKEAWAY" not in response.text
    assert "TOP_LEVEL_SERVER_ONLY_ANSWER" not in response.text
    assert "TOP_LEVEL_SERVER_ONLY_FEEDBACK" not in response.text
    assert "NESTED_SERVER_ONLY_METADATA" not in response.text
    assert len(payload["wargame_learning_checks"]) == 1
    exported_check = payload["wargame_learning_checks"][0]
    assert exported_check["id"]
    assert exported_check["session_id"] == str(session.id)
    assert exported_check["selected_answer_id"] == "verify-and-communicate"
    assert exported_check["is_correct"] is True
    assert exported_check["reflection"] == "I would verify before escalating."
    assert exported_check["scenario_pack_slug"] == "errant-missile"
    assert exported_check["scenario_pack_version"] == 1
    assert exported_check["submitted_at"]
    assert set(exported_check) == {
        "id",
        "session_id",
        "selected_answer_id",
        "is_correct",
        "reflection",
        "scenario_pack_slug",
        "scenario_pack_version",
        "submitted_at",
    }


def test_delete_account_requires_auth(client):
    response = client.request(
        "DELETE",
        "/api/auth/account",
        json={"password": "testpassword123", "confirm": True},
    )
    assert response.status_code == 401


def test_delete_account_requires_password_and_confirmation(client_db, auth_user):
    response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=auth_user["headers"],
        json={"password": "wrong-password", "confirm": True},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Password is incorrect"

    response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=auth_user["headers"],
        json={"password": "testpassword123", "confirm": False},
    )
    assert response.status_code == 422


def test_delete_account_cascades_user_data(client_db, db, auth_user):
    seeded = _seed_user_data(db, auth_user["user_id"])
    user_id = auth_user["user_id"]

    response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=auth_user["headers"],
        json={"password": "testpassword123", "confirm": True},
    )
    assert response.status_code == 200, response.text
    assert response.json()["user_id"] == str(user_id)
    assert "kshetra_token" in response.headers.get("set-cookie", "").lower()

    assert db.get(User, user_id) is None
    assert db.get(Scenario, seeded["scenario_id"]) is None
    assert db.get(SimulationRun, seeded["run_id"]) is None
    assert db.get(GameSession, seeded["session_id"]) is None
    run_id = seeded["run_id"]
    scenario_id = seeded["scenario_id"]
    session_id = seeded["session_id"]
    assert (
        db.query(ChatMessage).filter(ChatMessage.run_id == run_id).count() == 0
    )
    assert (
        db.query(UserNote)
        .filter((UserNote.run_id == run_id) | (UserNote.scenario_id == scenario_id))
        .count()
        == 0
    )
    assert (
        db.query(SimulationEvent).filter(SimulationEvent.run_id == run_id).count() == 0
    )
    assert (
        db.query(MapAnnotation).filter(MapAnnotation.run_id == run_id).count() == 0
    )
    assert (
        db.query(GameTurn).filter(GameTurn.session_id == session_id).count() == 0
    )
    assert (
        db.query(WargameLearningCheck)
        .filter(WargameLearningCheck.session_id == session_id)
        .count()
        == 0
    )
    assert (
        db.query(BatchRun).filter(BatchRun.user_id == user_id).count() == 0
    )

    me_response = client_db.get("/api/auth/me", headers=auth_user["headers"])
    assert me_response.status_code == 401


def test_deleted_account_token_is_invalid(client_db, db, auth_user):
    _seed_user_data(db, auth_user["user_id"])

    delete_response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=auth_user["headers"],
        json={"password": "testpassword123", "confirm": True},
    )
    assert delete_response.status_code == 200

    export_response = client_db.get("/api/auth/export", headers=auth_user["headers"])
    assert export_response.status_code == 401


def test_admin_account_cannot_self_delete(client_db, db, admin_headers):
    response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=admin_headers,
        json={"password": "testpassword123", "confirm": True},
    )
    assert response.status_code == 403
    assert "cannot be deleted" in response.json()["detail"]


def test_guest_account_cannot_self_delete(client_db, db):
    guest_hash = AuthService.hash_password("guest-dev-local")
    guest = User(
        email=f"guest-{uuid.uuid4().hex[:8]}@local.dev",
        hashed_password=guest_hash,
        display_name="Guest Analyst",
        role="guest",
    )
    db.add(guest)
    db.commit()

    token = AuthService.create_access_token(str(guest.id), guest.email)
    headers = {
        "Authorization": f"Bearer {token}",
        "Cookie": f"kshetra_token={token}",
    }

    response = client_db.request(
        "DELETE",
        "/api/auth/account",
        headers=headers,
        json={"password": "guest-dev-local", "confirm": True},
    )
    assert response.status_code == 403
    assert db.get(User, guest.id) is not None


def test_export_is_valid_json_attachment(client_db, db, auth_user):
    _seed_user_data(db, auth_user["user_id"])

    response = client_db.get("/api/auth/export", headers=auth_user["headers"])
    assert response.status_code == 200
    parsed = json.loads(response.text)
    assert parsed["profile"]["id"] == str(auth_user["user_id"])
