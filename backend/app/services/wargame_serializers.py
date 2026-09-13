"""Serialize wargame ORM rows to API schemas."""

from __future__ import annotations

from typing import Any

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


def sanitize_scenario_config(config: dict | None) -> dict:
    if not isinstance(config, dict):
        return {}

    def sanitize(value: Any) -> Any:
        if isinstance(value, dict):
            return {
                key: sanitize(nested)
                for key, nested in value.items()
                if isinstance(key, str)
                and not key.startswith("_")
                and key.lower() != "learning_check"
            }
        if isinstance(value, list):
            return [sanitize(item) for item in value]
        return value

    return sanitize(config)


def sanitize_resolved_state(resolved_state: dict | None) -> dict | None:
    """Copy persisted state without server-only scenario metadata."""
    if not isinstance(resolved_state, dict):
        return None
    state = dict(resolved_state)
    config = state.get("scenario_config")
    if isinstance(config, dict):
        state["scenario_config"] = sanitize_scenario_config(config)
    return state


def resolved_state_to_snapshot(resolved_state: dict | None) -> GameStateSnapshot | None:
    if not resolved_state:
        return None
    try:
        state_dict = sanitize_resolved_state(resolved_state)
        if state_dict is None:
            return None
        return GameStateSnapshot.model_validate(state_dict)
    except Exception:
        return None


def turn_to_record(turn: GameTurn) -> GameTurnRecord:
    resolved = resolved_state_to_snapshot(turn.resolved_state)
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
