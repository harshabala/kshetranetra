"""Branch wargame sessions from a historical turn."""

from __future__ import annotations

import copy
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.game_session import GameSession, GameTurn
from app.models.user import User
from app.schemas.wargame import GameStateSnapshot, Scene


def _session_title(resolved_state: dict | None, fallback: str = "Wargame") -> str:
    if not resolved_state:
        return fallback
    try:
        state = GameStateSnapshot.model_validate(resolved_state)
        if state.scenario_title:
            return state.scenario_title[:256]
    except Exception:
        pass
    return fallback


def branch_wargame_session(
    db: Session,
    *,
    source_session: GameSession,
    turn_id: UUID,
    user: User,
) -> GameSession:
    """Fork a new session from an earlier turn, copying history up to that point."""
    branch_turn = (
        db.query(GameTurn)
        .filter(
            GameTurn.id == turn_id,
            GameTurn.session_id == source_session.id,
        )
        .first()
    )
    if not branch_turn:
        raise ValueError("Turn not found in this session")

    source_turns = (
        db.query(GameTurn)
        .filter(
            GameTurn.session_id == source_session.id,
            GameTurn.turn_number <= branch_turn.turn_number,
        )
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    if not source_turns:
        raise ValueError("No turns to branch from")

    latest_state = source_turns[-1].resolved_state
    title = _session_title(latest_state, fallback=f"Branch · {source_session.player_side}")

    new_session = GameSession(
        user_id=user.id,
        scenario_id=source_session.scenario_id,
        player_side=source_session.player_side,
        status="active",
        current_turn=branch_turn.turn_number,
        parent_session_id=source_session.id,
        branch_from_turn_id=branch_turn.id,
        title=title,
        scenario_pack_slug=source_session.scenario_pack_slug,
        scenario_pack_version=source_session.scenario_pack_version,
    )
    db.add(new_session)
    db.flush()

    id_map: dict[UUID, UUID] = {}
    for old_turn in source_turns:
        scene_data = copy.deepcopy(old_turn.scene)
        if old_turn.id == branch_turn.id:
            scene_data["outcome"] = None
            scene_data["allow_freetext"] = True

        parent_id = id_map.get(old_turn.parent_turn_id) if old_turn.parent_turn_id else None
        new_turn = GameTurn(
            session_id=new_session.id,
            turn_number=old_turn.turn_number,
            parent_turn_id=parent_id,
            scene=scene_data,
            player_decision=old_turn.player_decision,
            resolved_state=copy.deepcopy(old_turn.resolved_state)
            if old_turn.resolved_state
            else None,
        )
        db.add(new_turn)
        db.flush()
        id_map[old_turn.id] = new_turn.id

    branch_scene = Scene.model_validate(branch_turn.scene)
    new_session.status = "complete" if branch_scene.outcome else "active"
    new_session.current_turn = branch_turn.turn_number
    db.commit()
    db.refresh(new_session)
    return new_session
