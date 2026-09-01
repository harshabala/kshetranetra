from __future__ import annotations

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
    tutorial: bool = True,
    status: str = "complete",
    slug: str = "errant-missile",
    version: int = 1,
    learning_check: dict | None = LEARNING_CHECK,
) -> GameSession:
    user_id = ensure_user(db)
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
        user_id=user_id,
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
    db.add(
        GameTurn(
            session_id=session.id,
            turn_number=3,
            scene={"turn": 3},
            resolved_state={"scenario_config": scenario_config},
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
