from __future__ import annotations

import uuid
from copy import deepcopy

import pytest
from sqlalchemy import inspect

from app.models.game_session import GameSession, GameTurn, WargameLearningCheck
from app.models.knowledge import ScenarioPack
from app.services.wargame_learning import (
    LearningCheckConflictError,
    get_learning_aggregate,
    get_learning_prompt,
    submit_learning_check,
)
from tests.conftest import ensure_user
from tests.test_wargame import MOCK_SCENE_TURN_1


LEARNING_CHECK = {
    "question": "Which response most directly reduces miscalculation?",
    "answers": [
        {
            "id": "verify-and-communicate",
            "label": "Verify the launch and communicate through official channels.",
            "feedback": "Correct. Verification and communication reduce uncertainty.",
        },
        {
            "id": "public-threat",
            "label": "Issue a public threat before checking the facts.",
            "feedback": "This can harden positions while uncertainty is still high.",
        },
    ],
    "correct_answer_id": "verify-and-communicate",
    "takeaway": "Credible communication can interrupt escalation driven by uncertainty.",
}


def _tutorial_session(
    db,
    *,
    user_id: uuid.UUID | None = None,
    tutorial: bool = True,
    status: str = "complete",
    slug: str = "errant-missile",
    version: int = 1,
    learning_check: dict | None = LEARNING_CHECK,
) -> GameSession:
    owner_id = user_id or ensure_user(db)
    pack_metadata = {"learning_check": deepcopy(learning_check)} if learning_check else {}
    pack = (
        db.query(ScenarioPack)
        .filter_by(slug=slug, version=version)
        .one_or_none()
    )
    if pack is None:
        pack = ScenarioPack(
            slug=slug,
            version=version,
            title="Errant Missile",
            status="published",
            source="test",
            metadata_json=pack_metadata,
        )
        db.add(pack)
        db.flush()

    session = GameSession(
        user_id=owner_id,
        player_side="IND",
        status=status,
        current_turn=3,
        is_tutorial=tutorial,
        scenario_pack_slug=slug,
        scenario_pack_version=version,
    )
    db.add(session)
    db.flush()
    scenario_config = {
        "scenario_pack": {"slug": slug, "version": version},
        "_scenario_pack_metadata_snapshot": {
            "slug": slug,
            "version": version,
            "metadata": pack_metadata,
        },
    }
    scene = dict(MOCK_SCENE_TURN_1)
    scene["turn"] = 3
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=3,
            scene=scene,
            resolved_state={
                "scenario_config": scenario_config,
                "world_state": {},
                "player_side": "IND",
            },
        )
    )
    db.commit()
    db.refresh(session)
    return session


def test_learning_check_schema_and_indexes_are_persistable():
    columns = {column.name: column for column in inspect(WargameLearningCheck).columns}
    assert columns["session_id"].nullable is False
    assert columns["selected_answer_id"].type.length == 160
    assert columns["reflection"].type.length == 2000
    assert columns["scenario_pack_slug"].type.length == 128
    assert "uq_wargame_learning_checks_session" in {
        constraint.name for constraint in WargameLearningCheck.__table__.constraints
    }
    assert "ix_wargame_learning_checks_pack" in {
        index.name for index in WargameLearningCheck.__table__.indexes
    }


def test_get_learning_prompt_uses_the_immutable_snapshot_without_exposing_answer_key(db):
    session = _tutorial_session(db)

    prompt = get_learning_prompt(session)

    assert prompt is not None
    assert prompt.available is True
    assert prompt.question == LEARNING_CHECK["question"]
    assert [answer.id for answer in prompt.answers] == [
        "verify-and-communicate",
        "public-threat",
    ]
    assert prompt.takeaway is None
    assert not hasattr(prompt, "correct_answer_id")
    assert all(not hasattr(answer, "feedback") for answer in prompt.answers)

    result = submit_learning_check(db, session, "verify-and-communicate", None)
    submitted_prompt = get_learning_prompt(session)
    assert result.takeaway == LEARNING_CHECK["takeaway"]
    assert submitted_prompt is not None
    assert submitted_prompt.takeaway == LEARNING_CHECK["takeaway"]


def test_submit_learning_check_marks_correctness_on_server_and_trims_reflection(db):
    session = _tutorial_session(db)

    result = submit_learning_check(
        db,
        session,
        "verify-and-communicate",
        "  Clear signals matter.  ",
    )

    assert result.submitted is True
    assert result.correct is True
    assert result.selected_answer_id == "verify-and-communicate"
    assert result.reflection == "Clear signals matter."
    persisted = db.query(WargameLearningCheck).filter_by(session_id=session.id).one()
    assert persisted.is_correct is True
    assert persisted.reflection == "Clear signals matter."
    assert (persisted.scenario_pack_slug, persisted.scenario_pack_version) == (
        "errant-missile",
        1,
    )


def test_submit_learning_check_computes_wrong_answer_on_server(db):
    session = _tutorial_session(db)

    result = submit_learning_check(db, session, "public-threat", None)

    assert result.correct is False
    assert "harden positions" in result.feedback


def test_conflicting_second_answer_is_rejected(db):
    session = _tutorial_session(db)
    submit_learning_check(db, session, "verify-and-communicate", None)

    with pytest.raises(LearningCheckConflictError):
        submit_learning_check(db, session, "public-threat", None)


def test_same_answer_retry_is_idempotent_and_returns_original_reflection(db):
    session = _tutorial_session(db)
    first = submit_learning_check(db, session, "verify-and-communicate", "First thought")

    retry = submit_learning_check(db, session, "verify-and-communicate", "Changed payload")

    assert retry.model_dump() == first.model_dump()
    assert db.query(WargameLearningCheck).filter_by(session_id=session.id).count() == 1


@pytest.mark.parametrize(
    ("kwargs", "message"),
    [
        ({"tutorial": False}, "tutorial sessions"),
        ({"status": "active"}, "complete"),
        ({"learning_check": None}, "unavailable"),
    ],
)
def test_submit_learning_check_rejects_ineligible_sessions(db, kwargs, message):
    session = _tutorial_session(db, **kwargs)

    with pytest.raises(ValueError, match=message):
        submit_learning_check(db, session, "verify-and-communicate", None)


def test_submit_learning_check_rejects_unknown_answer(db):
    session = _tutorial_session(db)

    with pytest.raises(ValueError, match="Unknown learning check answer"):
        submit_learning_check(db, session, "not-authored", None)


def test_get_learning_prompt_returns_none_for_ineligible_or_missing_content(db):
    assert get_learning_prompt(_tutorial_session(db, tutorial=False)) is None
    assert get_learning_prompt(_tutorial_session(db, status="active")) is None
    assert get_learning_prompt(_tutorial_session(db, learning_check=None)) is None


def test_learning_aggregate_counts_sessions_and_uses_zero_for_empty_denominators(db):
    submitted = _tutorial_session(db, slug="errant-missile")
    _tutorial_session(db, status="active", slug="errant-missile")
    _tutorial_session(db, slug="ind-chn")

    submit_learning_check(db, submitted, "verify-and-communicate", "Useful")

    aggregates = {
        (item.scenario_pack_slug, item.scenario_pack_version): item
        for item in get_learning_aggregate(db)
    }

    errant = aggregates[("errant-missile", 1)]
    assert errant.tutorial_starts == 2
    assert errant.completed_tutorials == 1
    assert errant.submitted_checks == 1
    assert errant.correct_checks == 1
    assert errant.reflections == 1
    assert errant.completion_rate == 0.5
    assert errant.learning_check_completion_rate == 1.0
    assert errant.comprehension_rate == 1.0
    assert errant.reflection_rate == 1.0

    other = aggregates[("ind-chn", 1)]
    assert other.tutorial_starts == 1
    assert other.completed_tutorials == 1
    assert other.submitted_checks == 0
    assert other.correct_checks == 0
    assert other.reflections == 0
    assert other.completion_rate == 1.0
    assert other.learning_check_completion_rate == 0.0
    assert other.comprehension_rate == 0.0
    assert other.reflection_rate == 0.0


def test_wargame_start_persists_and_returns_tutorial_flag(client_db, db, auth_user):
    from unittest.mock import patch
    from tests.test_wargame import MOCK_SCENE_TURN_1, _create_ready_scenario

    scenario = _create_ready_scenario(db, auth_user["user_id"])
    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1

        resp = client_db.post(
            "/api/wargame/start",
            json={
                "scenario_id": str(scenario.id),
                "player_side": "IND",
                "tutorial": True,
            },
            headers=auth_user["headers"],
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["session"]["is_tutorial"] is True

        session_id = data["session_id"]
        session = db.get(GameSession, uuid.UUID(session_id))
        assert session.is_tutorial is True


def test_learning_check_owner_get_and_post_flow(client_db, db, auth_user):
    session = _tutorial_session(db, user_id=auth_user["user_id"])

    # 1. GET prompt before submission
    resp = client_db.get(
        f"/api/wargame/{session.id}/learning-check",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["available"] is True
    assert data["question"] == LEARNING_CHECK["question"]
    assert len(data["answers"]) == 2
    assert "feedback" not in data["answers"][0]
    assert data["submitted"] is False
    assert data["selected_answer_id"] is None
    assert data["takeaway"] is None

    # 2. POST answer with reflection
    resp = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={
            "answer_id": "verify-and-communicate",
            "reflection": "Verification reduced danger.",
        },
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200, resp.text
    submitted_data = resp.json()
    assert submitted_data["submitted"] is True
    assert submitted_data["selected_answer_id"] == "verify-and-communicate"
    assert submitted_data["correct"] is True
    assert "Verification and communication reduce uncertainty" in submitted_data["feedback"]
    assert submitted_data["takeaway"] == LEARNING_CHECK["takeaway"]
    assert submitted_data["reflection"] == "Verification reduced danger."

    # 3. Same-answer retry is idempotent
    retry_resp = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={
            "answer_id": "verify-and-communicate",
            "reflection": "Ignored update.",
        },
        headers=auth_user["headers"],
    )
    assert retry_resp.status_code == 200, retry_resp.text
    assert retry_resp.json()["selected_answer_id"] == "verify-and-communicate"
    assert retry_resp.json()["reflection"] == "Verification reduced danger."

    # 4. Conflicting second answer raises 409
    conflict_resp = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={"answer_id": "public-threat"},
        headers=auth_user["headers"],
    )
    assert conflict_resp.status_code == 409, conflict_resp.text


    # 5. GET prompt after submission includes feedback, correctness, takeaway, reflection
    resp_after = client_db.get(
        f"/api/wargame/{session.id}/learning-check",
        headers=auth_user["headers"],
    )
    assert resp_after.status_code == 200, resp_after.text
    after_data = resp_after.json()
    assert after_data["submitted"] is True
    assert after_data["correct"] is True
    assert after_data["selected_answer_id"] == "verify-and-communicate"
    assert "Verification and communication reduce uncertainty" in after_data["feedback"]
    assert after_data["takeaway"] == LEARNING_CHECK["takeaway"]
    assert after_data["reflection"] == "Verification reduced danger."


def test_learning_check_permissions_and_validations(client_db, db, auth_user):
    from app.services.auth_service import AuthService
    from app.models.user import User

    client_db.cookies.clear()

    # Other user for ownership check
    other_user = User(
        id=uuid.uuid4(),
        email="other@test.local",
        hashed_password=AuthService.hash_password("password123"),
        display_name="Other User",
        role="user",
    )
    db.add(other_user)
    db.flush()
    other_token = AuthService.create_access_token(str(other_user.id), other_user.email)
    other_headers = {"Authorization": f"Bearer {other_token}"}

    session = _tutorial_session(db, user_id=auth_user["user_id"])

    # 1. Non-owner receives 403
    resp = client_db.get(
        f"/api/wargame/{session.id}/learning-check",
        headers=other_headers,
    )
    assert resp.status_code == 403, resp.text

    resp = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={"answer_id": "verify-and-communicate"},
        headers=other_headers,
    )
    assert resp.status_code == 403, resp.text

    # 2. Non-tutorial session receives 422
    non_tutorial = _tutorial_session(db, user_id=auth_user["user_id"], tutorial=False)
    resp = client_db.get(
        f"/api/wargame/{non_tutorial.id}/learning-check",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 422, resp.text

    resp = client_db.post(
        f"/api/wargame/{non_tutorial.id}/learning-check",
        json={"answer_id": "verify-and-communicate"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 422, resp.text

    # 3. Incomplete tutorial session receives 422
    incomplete = _tutorial_session(db, user_id=auth_user["user_id"], status="active")
    resp = client_db.get(
        f"/api/wargame/{incomplete.id}/learning-check",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 422, resp.text

    resp = client_db.post(
        f"/api/wargame/{incomplete.id}/learning-check",
        json={"answer_id": "verify-and-communicate"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 422, resp.text

    # 4. Missing authored learning check receives 404
    missing_content = _tutorial_session(
        db, user_id=auth_user["user_id"], learning_check=None
    )
    resp = client_db.get(
        f"/api/wargame/{missing_content.id}/learning-check",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 404, resp.text

    # 5. Unknown answer receives 422
    resp = client_db.post(
        f"/api/wargame/{missing_content.id}/learning-check",
        json={"answer_id": "verify-and-communicate"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 404, resp.text

    resp = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={"answer_id": "unknown-option"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 422, resp.text


def test_admin_cannot_read_or_submit_participant_learning_check(
    client_db, db, auth_user, admin_headers
):
    session = _tutorial_session(db, user_id=auth_user["user_id"])

    client_db.cookies.clear()
    get_response = client_db.get(
        f"/api/wargame/{session.id}/learning-check",
        headers=admin_headers,
    )
    post_response = client_db.post(
        f"/api/wargame/{session.id}/learning-check",
        json={"answer_id": "verify-and-communicate"},
        headers=admin_headers,
    )

    assert get_response.status_code == 403, get_response.text
    assert post_response.status_code == 403, post_response.text


def test_admin_learning_aggregate_endpoint(client_db, db, auth_user, admin_headers):
    # 1. Non-admin receives 403
    client_db.cookies.clear()
    forbidden = client_db.get(
        "/api/admin/wargame-learning",
        headers=auth_user["headers"],
    )
    assert forbidden.status_code == 403, forbidden.text

    # 2. Seed tutorial data and submit a check
    session = _tutorial_session(db, user_id=auth_user["user_id"], slug="errant-missile", version=1)
    _tutorial_session(db, user_id=auth_user["user_id"], slug="errant-missile", version=1, status="active")
    submit_learning_check(db, session, "verify-and-communicate", "Clear takeaway.")

    # 3. Admin receives 200 with aggregate-only metrics
    client_db.cookies.clear()
    resp = client_db.get(
        "/api/admin/wargame-learning",
        headers=admin_headers,
    )
    assert resp.status_code == 200, resp.text
    items = resp.json()
    assert isinstance(items, list)
    assert len(items) >= 1

    errant = next(
        item for item in items
        if item["scenario_pack_slug"] == "errant-missile" and item["scenario_pack_version"] == 1
    )
    expected_keys = {
        "scenario_pack_slug",
        "scenario_pack_version",
        "tutorial_starts",
        "completed_tutorials",
        "submitted_checks",
        "correct_checks",
        "reflections",
        "completion_rate",
        "learning_check_completion_rate",
        "comprehension_rate",
        "reflection_rate",
    }
    assert set(errant.keys()) == expected_keys
    assert errant["tutorial_starts"] == 2
    assert errant["completed_tutorials"] == 1
    assert errant["submitted_checks"] == 1
    assert errant["correct_checks"] == 1
    assert errant["reflections"] == 1
    assert errant["completion_rate"] == 0.5
    assert errant["learning_check_completion_rate"] == 1.0
    assert errant["comprehension_rate"] == 1.0
    assert errant["reflection_rate"] == 1.0

    # Ensure no PII, reflections, answer IDs, user IDs, or session IDs are exposed
    disallowed_keys = {"reflection", "user_id", "session_id", "answer_id", "answers", "feedback", "selected_answer_id"}
    for item in items:
        assert set(item.keys()).isdisjoint(disallowed_keys)


def test_turn_state_and_detail_do_not_leak_scenario_pack_metadata_snapshot(client_db, db, auth_user):
    headers = auth_user["headers"]
    session = _tutorial_session(db, user_id=auth_user["user_id"], slug="errant-missile", version=1, status="complete")

    # 1. Verify GET /api/wargame/{session_id} does not contain _scenario_pack_metadata_snapshot in resolved_state
    resp = client_db.get(f"/api/wargame/{session.id}", headers=headers)
    assert resp.status_code == 200, resp.text
    detail = resp.json()
    resolved = detail.get("resolved_state")
    assert resolved is not None
    scenario_cfg = resolved.get("scenario_config", {})
    assert "_scenario_pack_metadata_snapshot" not in scenario_cfg
    for key in scenario_cfg:
        assert not key.startswith("_")

    # 2. Verify GET /api/wargame/{session_id}/turns does not leak it in turn records
    resp_turns = client_db.get(f"/api/wargame/{session.id}/turns", headers=headers)
    assert resp_turns.status_code == 200, resp_turns.text
    turns_data = resp_turns.json().get("turns", [])
    assert len(turns_data) >= 1
    for turn in turns_data:
        turn_resolved = turn.get("resolved_state")
        if turn_resolved:
            turn_cfg = turn_resolved.get("scenario_config", {})
            assert "_scenario_pack_metadata_snapshot" not in turn_cfg
            for key in turn_cfg:
                assert not key.startswith("_")
