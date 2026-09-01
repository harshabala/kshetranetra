"""Serialize wargame ORM rows to API schemas."""

from __future__ import annotations

from app.models.game_session import GameSession, GameTurn
from app.schemas.wargame import GameStateSnapshot, GameTurnRecord, Scene, WargameSessionSummary


def scenario_title_from_turn(turn: GameTurn | None) -> str | None:
    if not turn or not turn.resolved_state:
        return None
    try:
        state = GameStateSnapshot.model_validate(turn.resolved_state)
        return state.scenario_title or None
    except Exception:
        return None


def session_to_summary(
    session: GameSession,
    latest_turn: GameTurn | None,
) -> WargameSessionSummary:
    scenario_title = scenario_title_from_turn(latest_turn)
    title = session.title or scenario_title
    return WargameSessionSummary(
        id=session.id,
        title=title,
        scenario_title=scenario_title,
        player_side=session.player_side,
        status=session.status,
        is_tutorial=session.is_tutorial,
        current_turn=session.current_turn,
        parent_session_id=session.parent_session_id,
        branch_from_turn_id=session.branch_from_turn_id,
        share_token=session.share_token,
        outcome=session.outcome,
        final_score=session.final_score,
        created_at=session.created_at,
        updated_at=session.updated_at,
    )


def turn_to_record(turn: GameTurn) -> GameTurnRecord:
    resolved = None
    if turn.resolved_state:
        resolved = GameStateSnapshot.model_validate(turn.resolved_state)
    return GameTurnRecord(
        id=turn.id,
        session_id=turn.session_id,
        turn_number=turn.turn_number,
        parent_turn_id=turn.parent_turn_id,
        scene=Scene.model_validate(turn.scene),
        player_decision=turn.player_decision,
        resolved_state=resolved,
        llm_model=turn.llm_model,
        prompt_hash=turn.prompt_hash,
        created_at=turn.created_at,
    )
