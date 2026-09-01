"""Server-owned persistence and scoring for curated tutorial learning checks."""

from __future__ import annotations

from collections.abc import Mapping
from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, object_session

from app.models.game_session import GameSession, GameTurn, WargameLearningCheck
from app.schemas.wargame import (
    LearningCheckAnswer,
    LearningCheckPrompt,
    LearningCheckResponse,
    WargameLearningAggregate,
)


class LearningCheckConflictError(ValueError):
    """Raised when a session attempts to submit a different second answer."""


_SNAPSHOT_KEY = "_scenario_pack_metadata_snapshot"
_COMPLETE_STATUSES = frozenset({"complete", "completed"})


def _is_complete(session: GameSession) -> bool:
    return session.status in _COMPLETE_STATUSES


def _pack_ref(session: GameSession) -> tuple[str, int] | None:
    if not session.scenario_pack_slug or session.scenario_pack_version is None:
        return None
    return session.scenario_pack_slug, session.scenario_pack_version


def _latest_snapshot_config(session: GameSession) -> Mapping | None:
    """Read the immutable scenario-pack snapshot from the latest persisted turn."""
    db = object_session(session)
    if db is None:
        return None
    turn = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.desc())
        .first()
    )
    if turn is None or not isinstance(turn.resolved_state, Mapping):
        return None
    config = turn.resolved_state.get("scenario_config")
    return config if isinstance(config, Mapping) else None


def _learning_check_content(session: GameSession) -> dict | None:
    """Return a validated-enough copy of the session's authored check metadata.

    The service deliberately reads only the launch-time metadata snapshot. It
    never re-reads a mutable scenario-pack row while scoring a learner's answer.
    """
    ref = _pack_ref(session)
    if ref is None:
        return None
    config = _latest_snapshot_config(session)
    if config is None:
        return None
    config_ref = config.get("scenario_pack")
    if not isinstance(config_ref, Mapping):
        return None
    try:
        if (str(config_ref.get("slug")), int(config_ref.get("version"))) != ref:
            return None
    except (TypeError, ValueError):
        return None
    snapshot = config.get(_SNAPSHOT_KEY)
    if not isinstance(snapshot, Mapping):
        return None
    if snapshot.get("slug") != ref[0] or snapshot.get("version") != ref[1]:
        return None
    metadata = snapshot.get("metadata")
    if not isinstance(metadata, Mapping):
        return None
    learning_check = metadata.get("learning_check")
    if not isinstance(learning_check, Mapping):
        return None
    question = learning_check.get("question")
    answers = learning_check.get("answers")
    correct_answer_id = learning_check.get("correct_answer_id")
    takeaway = learning_check.get("takeaway")
    if (
        not isinstance(question, str)
        or not question.strip()
        or not isinstance(answers, list)
        or not 2 <= len(answers) <= 4
        or not isinstance(correct_answer_id, str)
        or not correct_answer_id
        or len(question) > 600
        or not isinstance(takeaway, str)
        or not takeaway.strip()
        or len(takeaway) > 900
    ):
        return None
    normalized_answers: list[dict[str, str]] = []
    answer_ids: set[str] = set()
    for answer in answers:
        if not isinstance(answer, Mapping):
            return None
        answer_id = answer.get("id")
        label = answer.get("label")
        feedback = answer.get("feedback")
        if (
            not isinstance(answer_id, str)
            or not answer_id
            or len(answer_id) > 160
            or answer_id in answer_ids
            or not isinstance(label, str)
            or not label.strip()
            or len(label) > 240
            or not isinstance(feedback, str)
            or not feedback.strip()
            or len(feedback) > 600
        ):
            return None
        answer_ids.add(answer_id)
        normalized_answers.append(
            {"id": answer_id, "label": label, "feedback": feedback}
        )
    if not normalized_answers or correct_answer_id not in answer_ids:
        return None
    return {
        "question": question,
        "answers": normalized_answers,
        "correct_answer_id": correct_answer_id,
        "takeaway": takeaway,
    }


def _eligible_content(session: GameSession) -> dict:
    if not session.is_tutorial:
        raise ValueError("Learning checks are only available for tutorial sessions")
    if not _is_complete(session):
        raise ValueError("Learning check is available after the tutorial is complete")
    content = _learning_check_content(session)
    if content is None:
        raise ValueError("Authored learning check is unavailable")
    return content


def _find_answer(content: Mapping, answer_id: str) -> Mapping:
    answer = next(
        (
            item
            for item in content["answers"]
            if isinstance(item, Mapping) and item.get("id") == answer_id
        ),
        None,
    )
    if answer is None:
        raise ValueError("Unknown learning check answer")
    return answer


def _response(row: WargameLearningCheck, content: Mapping) -> LearningCheckResponse:
    answer = _find_answer(content, row.selected_answer_id)
    return LearningCheckResponse(
        submitted=True,
        selected_answer_id=row.selected_answer_id,
        correct=bool(row.is_correct),
        feedback=str(answer["feedback"]),
        takeaway=str(content["takeaway"]),
        reflection=row.reflection,
    )


def get_learning_prompt(session: GameSession) -> LearningCheckPrompt | None:
    """Return the authored prompt for an eligible session, if one exists."""
    if not session.is_tutorial or not _is_complete(session):
        return None
    content = _learning_check_content(session)
    if content is None:
        return None
    prompt = LearningCheckPrompt(
        available=True,
        question=content["question"],
        answers=[
            LearningCheckAnswer(id=answer["id"], label=answer["label"])
            for answer in content["answers"]
        ],
    )
    db = object_session(session)
    if db is None:
        return prompt
    row = (
        db.query(WargameLearningCheck)
        .filter(WargameLearningCheck.session_id == session.id)
        .one_or_none()
    )
    if row is None:
        return prompt
    answer = _find_answer(content, row.selected_answer_id)
    return prompt.model_copy(
        update={
            "submitted": True,
            "selected_answer_id": row.selected_answer_id,
            "correct": bool(row.is_correct),
            "feedback": str(answer["feedback"]),
            "takeaway": content["takeaway"],
            "reflection": row.reflection,
        }
    )


def submit_learning_check(
    db: Session,
    session: GameSession,
    answer_id: str,
    reflection: str | None,
) -> LearningCheckResponse:
    """Score and persist one authored answer for a completed tutorial.

    Correctness is computed from the pack snapshot's answer key. A second
    request with the same answer is safe to retry; a different answer cannot
    overwrite the original learner response.
    """
    content = _eligible_content(session)
    answer = _find_answer(content, answer_id)
    existing = (
        db.query(WargameLearningCheck)
        .filter(WargameLearningCheck.session_id == session.id)
        .one_or_none()
    )
    if existing is not None:
        if existing.selected_answer_id != answer_id:
            raise LearningCheckConflictError(
                "A different learning check answer has already been submitted"
            )
        return _response(existing, content)

    if reflection is not None and not isinstance(reflection, str):
        raise ValueError("Reflection must be text")
    cleaned_reflection = reflection.strip() if reflection is not None else None
    if cleaned_reflection == "":
        cleaned_reflection = None
    if cleaned_reflection is not None and len(cleaned_reflection) > 2000:
        raise ValueError("Reflection must be at most 2000 characters")

    row = WargameLearningCheck(
        session_id=session.id,
        selected_answer_id=answer_id,
        is_correct=answer_id == content["correct_answer_id"],
        reflection=cleaned_reflection,
        scenario_pack_slug=session.scenario_pack_slug,
        scenario_pack_version=session.scenario_pack_version,
        submitted_at=datetime.now(timezone.utc),
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        # Two browser retries can race before either sees the unique row.
        # Re-read the winner and preserve the same-answer idempotency contract.
        db.rollback()
        existing = (
            db.query(WargameLearningCheck)
            .filter(WargameLearningCheck.session_id == session.id)
            .one_or_none()
        )
        if existing is None:
            raise
        if existing.selected_answer_id != answer_id:
            raise LearningCheckConflictError(
                "A different learning check answer has already been submitted"
            )
        return _response(existing, content)
    db.refresh(row)
    return _response(row, content)


def get_learning_aggregate(db: Session) -> list[WargameLearningAggregate]:
    """Return aggregate outcomes without loading or exposing reflections."""
    stats: dict[tuple[str, int], dict[str, int]] = {}
    tutorial_sessions = (
        db.query(GameSession)
        .filter(GameSession.is_tutorial.is_(True))
        .all()
    )
    for session in tutorial_sessions:
        ref = _pack_ref(session)
        if ref is None:
            # A tutorial without an immutable curated pack has no authored
            # learning contract and is intentionally absent from this report.
            continue
        bucket = stats.setdefault(
            ref,
            {
                "tutorial_starts": 0,
                "completed_tutorials": 0,
                "submitted_checks": 0,
                "correct_checks": 0,
                "reflections": 0,
            },
        )
        bucket["tutorial_starts"] += 1
        if _is_complete(session):
            bucket["completed_tutorials"] += 1

    checks = db.query(WargameLearningCheck).all()
    for check in checks:
        ref = (check.scenario_pack_slug, check.scenario_pack_version)
        bucket = stats.get(ref)
        if bucket is None:
            continue
        bucket["submitted_checks"] += 1
        if check.is_correct:
            bucket["correct_checks"] += 1
        if check.reflection and check.reflection.strip():
            bucket["reflections"] += 1

    result: list[WargameLearningAggregate] = []
    for (slug, version), bucket in sorted(stats.items()):
        starts = bucket["tutorial_starts"]
        completed = bucket["completed_tutorials"]
        submitted = bucket["submitted_checks"]
        result.append(
            WargameLearningAggregate(
                scenario_pack_slug=slug,
                scenario_pack_version=version,
                tutorial_starts=starts,
                completed_tutorials=completed,
                submitted_checks=submitted,
                correct_checks=bucket["correct_checks"],
                reflections=bucket["reflections"],
                completion_rate=completed / starts if starts else 0.0,
                learning_check_completion_rate=submitted / completed if completed else 0.0,
                comprehension_rate=bucket["correct_checks"] / submitted if submitted else 0.0,
                reflection_rate=bucket["reflections"] / submitted if submitted else 0.0,
            )
        )
    return result
