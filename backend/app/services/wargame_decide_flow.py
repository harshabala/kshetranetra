"""Shared wargame decide execution for REST and SSE endpoints."""

from __future__ import annotations

from collections.abc import Callable
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import logging

from app.config import settings
from app.metrics import record_wargame_turn
from app.models.game_session import GameSession, GameTurn
from app.models.user import User
from app.schemas.wargame import Scene, WargameDecideRequest
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
)
from app.services.llm_health import public_llm_error
from app.services.wargame_master import WargameMaster

logger = logging.getLogger(__name__)


class DecideFlowError(Exception):
    """Maps to HTTP errors in routers."""

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def _existing_next_scene(
    db: Session,
    session: GameSession,
    acting_turn_number: int | None,
) -> Scene | None:
    if acting_turn_number is None:
        return None
    next_turn_number = acting_turn_number + 1
    existing = (
        db.query(GameTurn)
        .filter(
            GameTurn.session_id == session.id,
            GameTurn.turn_number == next_turn_number,
        )
        .first()
    )
    if existing is None:
        return None
    return Scene.model_validate(existing.scene)


def _scene_after_integrity_conflict(
    db: Session,
    session_id: UUID,
) -> Scene | None:
    refreshed_session = db.query(GameSession).filter_by(id=session_id).first()
    if refreshed_session is None:
        raise DecideFlowError(404, "Game session not found")
    existing_turn = (
        db.query(GameTurn)
        .filter(
            GameTurn.session_id == session_id,
            GameTurn.turn_number == refreshed_session.current_turn,
        )
        .first()
    )
    if existing_turn is None:
        raise DecideFlowError(409, "Concurrent turn conflict — please retry")
    return Scene.model_validate(existing_turn.scene)


def execute_decide(
    db: Session,
    *,
    session: GameSession,
    body: WargameDecideRequest,
    current_user: User,
    on_progress: Callable[[str], None] | None = None,
    commit: bool = True,
) -> Scene:
    """Resolve a wargame turn. Raises DecideFlowError on client/server failures."""
    if not body.choice_id and not body.freetext:
        raise DecideFlowError(400, "choice_id or freetext is required")
    if body.choice_id and body.freetext:
        raise DecideFlowError(400, "Provide choice_id or freetext, not both")
    if session.status == "complete":
        raise DecideFlowError(400, "Game session is already complete")

    cached = _existing_next_scene(db, session, body.acting_turn)
    if cached is not None:
        return cached

    if (session.current_turn or 0) >= settings.max_turns_per_war:
        raise DecideFlowError(
            400,
            f"This war has reached the {settings.max_turns_per_war}-turn limit. "
            "Branch from an earlier turn to keep playing.",
        )

    try:
        check_can_consume(db, current_user.id, UsageKind.LLM_TURN)
    except UsageLimitExceeded as exc:
        raise DecideFlowError(429, exc.message) from exc

    master = WargameMaster()
    try:
        scene = master.resolve_turn(
            db,
            session=session,
            choice_id=body.choice_id,
            freetext=body.freetext,
            nuclear_release_confirmed=body.nuclear_release_confirmed,
            on_progress=on_progress,
            commit=commit,
        )
    except ValueError as exc:
        raise DecideFlowError(400, str(exc)) from exc
    except IntegrityError:
        db.rollback()
        return _scene_after_integrity_conflict(db, session.id)
    except Exception as exc:
        db.rollback()
        logger.exception("Wargame turn resolution failed session=%s", session.id)
        is_429 = getattr(exc, "status_code", None) == 429 or (exc.__cause__ and getattr(exc.__cause__, "status_code", None) == 429)
        if is_429:
            raise DecideFlowError(503, public_llm_error(exc)) from exc
        raise DecideFlowError(502, public_llm_error(exc)) from exc

    try:
        consume(db, current_user.id, UsageKind.LLM_TURN)
    except UsageLimitExceeded as exc:
        db.rollback()
        raise DecideFlowError(429, exc.message) from exc
    if commit:
        db.commit()
        record_wargame_turn("decide")
    return scene
