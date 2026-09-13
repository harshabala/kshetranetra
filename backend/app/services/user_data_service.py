"""GDPR/CCPA user data export and account deletion with cascade cleanup."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.models.annotation import MapAnnotation
from app.models.batch_run import BatchRun
from app.models.changelog import ScenarioChangeLog
from app.models.chat import ChatMessage, UserNote
from app.models.drawing import MapDrawing
from app.models.game_session import GameSession, GameTurn, WargameLearningCheck
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.services.wargame_serializers import sanitize_resolved_state


def _iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def _delete_scenarios_cascade(db: Session, scenario_ids: list[uuid.UUID]) -> None:
    """Delete scenarios and all dependent simulation artifacts."""
    if not scenario_ids:
        return

    run_ids = [
        row.id
        for row in db.query(SimulationRun.id)
        .filter(SimulationRun.scenario_id.in_(scenario_ids))
        .all()
    ]

    if run_ids:
        db.query(MapAnnotation).filter(MapAnnotation.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(MapDrawing).filter(MapDrawing.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(ForcePosition).filter(ForcePosition.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(SupplyLine).filter(SupplyLine.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(AirDefenseZone).filter(AirDefenseZone.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(SimulationEvent).filter(SimulationEvent.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(ChatMessage).filter(ChatMessage.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(UserNote).filter(UserNote.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(SimulationRun).filter(SimulationRun.scenario_id.in_(scenario_ids)).delete(
            synchronize_session=False
        )

    db.query(ScenarioChangeLog).filter(
        ScenarioChangeLog.scenario_id.in_(scenario_ids)
    ).delete(synchronize_session=False)
    db.query(UserNote).filter(UserNote.scenario_id.in_(scenario_ids)).delete(
        synchronize_session=False
    )
    db.query(Scenario).filter(Scenario.id.in_(scenario_ids)).delete(
        synchronize_session=False
    )


def _delete_game_sessions_for_user(db: Session, user_id: uuid.UUID) -> None:
    """Delete all wargame sessions and turns owned by the user."""
    session_ids = [
        row.id
        for row in db.query(GameSession.id).filter(GameSession.user_id == user_id).all()
    ]
    if not session_ids:
        return

    # Break self-referential FKs before deleting turns/sessions.
    db.query(GameSession).filter(GameSession.id.in_(session_ids)).update(
        {GameSession.branch_from_turn_id: None, GameSession.parent_session_id: None},
        synchronize_session=False,
    )
    db.query(GameTurn).filter(GameTurn.session_id.in_(session_ids)).delete(
        synchronize_session=False
    )
    db.query(GameSession).filter(GameSession.user_id == user_id).delete(
        synchronize_session=False
    )


def delete_user_and_data(db: Session, user: User) -> None:
    """Hard-delete a user and cascade-delete or remove all owned records."""
    user_id = user.id

    scenario_ids = [
        row.id
        for row in db.query(Scenario.id).filter(Scenario.user_id == user_id).all()
    ]

    _delete_game_sessions_for_user(db, user_id)
    db.query(BatchRun).filter(BatchRun.user_id == user_id).delete(synchronize_session=False)
    _delete_scenarios_cascade(db, scenario_ids)

    db.delete(user)
    db.commit()


def build_user_export(db: Session, user: User) -> dict[str, Any]:
    """Assemble a JSON-serializable export of the user's personal data."""
    user_id = user.id
    exported_at = datetime.now(timezone.utc)

    scenarios = (
        db.query(Scenario).filter(Scenario.user_id == user_id).order_by(Scenario.created_at).all()
    )
    scenario_ids = [scenario.id for scenario in scenarios]

    runs: list[SimulationRun] = []
    if scenario_ids:
        runs = (
            db.query(SimulationRun)
            .filter(SimulationRun.scenario_id.in_(scenario_ids))
            .order_by(SimulationRun.started_at)
            .all()
        )
    run_ids = [run.id for run in runs]

    chat_messages: list[ChatMessage] = []
    user_notes: list[UserNote] = []
    events: list[SimulationEvent] = []
    if run_ids:
        chat_messages = (
            db.query(ChatMessage)
            .filter(ChatMessage.run_id.in_(run_ids))
            .order_by(ChatMessage.created_at)
            .all()
        )
        user_notes = (
            db.query(UserNote)
            .filter(UserNote.run_id.in_(run_ids))
            .order_by(UserNote.created_at)
            .all()
        )
        events = (
            db.query(SimulationEvent)
            .filter(SimulationEvent.run_id.in_(run_ids))
            .order_by(SimulationEvent.step_number)
            .all()
        )

    scenario_notes = (
        db.query(UserNote)
        .filter(UserNote.scenario_id.in_(scenario_ids))
        .order_by(UserNote.created_at)
        .all()
        if scenario_ids
        else []
    )
    notes_by_id: dict[uuid.UUID, UserNote] = {}
    for note in [*scenario_notes, *user_notes]:
        notes_by_id[note.id] = note
    all_notes = sorted(notes_by_id.values(), key=lambda note: note.created_at or exported_at)

    sessions = (
        db.query(GameSession)
        .filter(GameSession.user_id == user_id)
        .order_by(GameSession.created_at)
        .all()
    )
    session_ids = [session.id for session in sessions]
    turns: list[GameTurn] = []
    if session_ids:
        turns = (
            db.query(GameTurn)
            .filter(GameTurn.session_id.in_(session_ids))
            .order_by(GameTurn.turn_number)
            .all()
        )
    learning_checks: list[WargameLearningCheck] = []
    if session_ids:
        learning_checks = (
            db.query(WargameLearningCheck)
            .filter(WargameLearningCheck.session_id.in_(session_ids))
            .order_by(WargameLearningCheck.submitted_at)
            .all()
        )

    batch_runs = (
        db.query(BatchRun)
        .filter(BatchRun.user_id == user_id)
        .order_by(BatchRun.created_at)
        .all()
    )

    return {
        "export_version": "1.0",
        "exported_at": _iso(exported_at),
        "profile": {
            "id": str(user.id),
            "email": user.email,
            "display_name": user.display_name,
            "role": user.role,
            "is_active": user.is_active,
            "tos_accepted_at": _iso(user.tos_accepted_at),
            "created_at": _iso(user.created_at),
            "updated_at": _iso(user.updated_at),
        },
        "scenarios": [
            {
                "id": str(scenario.id),
                "prompt_text": scenario.prompt_text,
                "status": scenario.status,
                "time_resolution": scenario.time_resolution,
                "world_state_snapshot": scenario.world_state_snapshot,
                "created_at": _iso(scenario.created_at),
            }
            for scenario in scenarios
        ],
        "simulation_runs": [
            {
                "id": str(run.id),
                "scenario_id": str(run.scenario_id),
                "run_number": run.run_number,
                "total_steps": run.total_steps,
                "outcome_summary": run.outcome_summary,
                "llm_provider": run.llm_provider,
                "share_token": run.share_token,
                "started_at": _iso(run.started_at),
                "completed_at": _iso(run.completed_at),
            }
            for run in runs
        ],
        "simulation_events": [
            {
                "id": str(event.id),
                "run_id": str(event.run_id),
                "step_number": event.step_number,
                "event_type": event.event_type,
                "description": event.description,
                "data": event.data,
                "sim_time": event.sim_time,
                "created_at": _iso(event.created_at),
            }
            for event in events
        ],
        "chat_messages": [
            {
                "id": str(message.id),
                "run_id": str(message.run_id),
                "role": message.role,
                "content": message.content,
                "triggered_fork": message.triggered_fork,
                "fork_run_id": str(message.fork_run_id) if message.fork_run_id else None,
                "created_at": _iso(message.created_at),
            }
            for message in chat_messages
        ],
        "user_notes": [
            {
                "id": str(note.id),
                "scenario_id": str(note.scenario_id) if note.scenario_id else None,
                "run_id": str(note.run_id) if note.run_id else None,
                "step_number": note.step_number,
                "content": note.content,
                "created_at": _iso(note.created_at),
            }
            for note in all_notes
        ],
        "game_sessions": [
            {
                "id": str(session.id),
                "scenario_id": str(session.scenario_id) if session.scenario_id else None,
                "player_side": session.player_side,
                "status": session.status,
                "current_turn": session.current_turn,
                "parent_session_id": (
                    str(session.parent_session_id) if session.parent_session_id else None
                ),
                "share_token": session.share_token,
                "title": session.title,
                "outcome": session.outcome,
                "final_score": session.final_score,
                "created_at": _iso(session.created_at),
                "updated_at": _iso(session.updated_at),
            }
            for session in sessions
        ],
        "game_turns": [
            {
                "id": str(turn.id),
                "session_id": str(turn.session_id),
                "turn_number": turn.turn_number,
                "parent_turn_id": str(turn.parent_turn_id) if turn.parent_turn_id else None,
                "scene": turn.scene,
                "player_decision": turn.player_decision,
                "resolved_state": sanitize_resolved_state(turn.resolved_state),
                "created_at": _iso(turn.created_at),
            }
            for turn in turns
        ],
        "wargame_learning_checks": [
            {
                "id": str(check.id),
                "session_id": str(check.session_id),
                "selected_answer_id": check.selected_answer_id,
                "is_correct": check.is_correct,
                "reflection": check.reflection,
                "scenario_pack_slug": check.scenario_pack_slug,
                "scenario_pack_version": check.scenario_pack_version,
                "submitted_at": _iso(check.submitted_at),
            }
            for check in learning_checks
        ],
        "batch_runs": [
            {
                "id": str(batch_run.id),
                "scenario_id": str(batch_run.scenario_id),
                "run_count": batch_run.run_count,
                "status": batch_run.status,
                "child_run_ids": batch_run.child_run_ids,
                "summary": batch_run.summary,
                "created_at": _iso(batch_run.created_at),
                "completed_at": _iso(batch_run.completed_at),
            }
            for batch_run in batch_runs
        ],
    }
