import asyncio
import logging
import uuid

from fastapi import WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.config import settings as app_settings
from app.database import SessionLocal
from app.middleware.rate_limit import allow_llm_action
from app.dependencies.ownership import check_game_session_ownership
from app.metrics import record_wargame_turn
from app.models.game_session import GameSession, GameTurn
from app.schemas.wargame import WargameDecideRequest
from app.services.alert_broadcaster import alert_broadcaster
from app.services.job_queue import JobQueueUnavailable, cancel_job, enqueue_scene_images
from app.services.llm_health import format_llm_error_for_user
from app.services.usage_limits import UsageLimitExceeded
from app.services.wargame_decide_flow import DecideFlowError, execute_decide
from app.services.wargame_serializers import scenario_title_from_turn
from app.ws.simulation_ws import _authenticate_websocket, _friendly_error, _is_llm_failure

logger = logging.getLogger(__name__)


def _session_title(session: GameSession, latest_turn: GameTurn | None) -> str:
    if session.title:
        return session.title
    scenario_title = scenario_title_from_turn(latest_turn)
    if scenario_title:
        return scenario_title
    return f"Wargame {str(session.id)[:8]}"


async def wargame_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()
    db = SessionLocal()
    connected_user_id: str | None = None

    try:
        user = await _authenticate_websocket(websocket, db)
        if not user:
            return
        connected_user_id = str(user.id)
        logger.info(
            "Wargame WS connected",
            extra={"session_id": session_id, "user_id": connected_user_id},
        )

        try:
            session_uuid = uuid.UUID(session_id)
        except ValueError:
            await websocket.send_json(
                {"type": "error", "message": "Invalid session id", "recoverable": False}
            )
            await websocket.close(code=4400)
            return

        session = db.get(GameSession, session_uuid)
        if not session:
            await websocket.send_json(
                {"type": "error", "message": "Game session not found", "recoverable": False}
            )
            await websocket.close(code=4004)
            return

        try:
            check_game_session_ownership(session, user)
        except Exception:
            await websocket.send_json(
                {"type": "error", "message": "Not authorized", "recoverable": False}
            )
            await websocket.close(code=4003)
            return

        if session.status == "complete":
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Game session is already complete",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return

        msg = await websocket.receive_json()
        if msg.get("action") != "decide":
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Expected action: decide",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return

        try:
            body = WargameDecideRequest.model_validate(
                {
                    key: msg.get(key)
                    for key in (
                        "choice_id",
                        "freetext",
                        "nuclear_release_confirmed",
                        "acting_turn",
                    )
                    if msg.get(key) is not None
                }
            )
        except ValidationError:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Invalid decide payload",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return

        if not body.choice_id and not body.freetext:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "choice_id or freetext is required",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return
        if body.choice_id and body.freetext:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Provide choice_id or freetext, not both",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return

        if not await allow_llm_action(
            f"user:{user.id}", app_settings.rate_limit_llm_per_minute
        ):
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Too many AI actions in a short time. Wait a minute and retry.",
                    "error_kind": "rate_limited",
                    "retry_after": 60,
                    "recoverable": True,
                }
            )
            await websocket.close(code=4429)
            return

        await websocket.send_json({"type": "resolving", "phase": "adjudicating"})

        progress_phases: list[str] = []

        def on_progress(phase: str) -> None:
            if phase == "adjudicating":
                return
            progress_phases.append(phase)

        # Share the REST/SSE decide flow so the socket honours the same
        # idempotency key (acting_turn), quota checks, and validation. The LLM
        # call is blocking, so run it off the event loop; the turn is only
        # committed after the image job has been scheduled below.
        try:
            scene = await asyncio.to_thread(
                execute_decide,
                db,
                session=session,
                body=body,
                current_user=user,
                on_progress=on_progress,
                commit=False,
            )
        except DecideFlowError as exc:
            db.rollback()
            cause = exc.__cause__
            if exc.status_code == 429:
                payload = {
                    "type": "error",
                    "message": exc.detail,
                    "error_kind": "rate_limited",
                    "recoverable": True,
                }
                if isinstance(cause, UsageLimitExceeded):
                    payload["retry_after"] = cause.retry_after_seconds()
                await websocket.send_json(payload)
                await websocket.close(code=4429)
                return
            if exc.status_code < 500:
                await websocket.send_json(
                    {"type": "error", "message": exc.detail, "recoverable": True}
                )
                await websocket.close(code=4400)
                return
            if isinstance(cause, Exception) and _is_llm_failure(cause):
                logger.error(
                    "Wargame WS LLM failure",
                    extra={
                        "session_id": session_id,
                        "user_id": connected_user_id,
                        "error_kind": _friendly_error(cause).get("error_kind"),
                    },
                    exc_info=True,
                )
                await websocket.send_json(_friendly_error(cause))
            else:
                logger.exception(
                    "Wargame WS turn resolution failed",
                    extra={"session_id": session_id, "user_id": connected_user_id},
                )
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": "Turn resolution failed. Please retry.",
                        "recoverable": True,
                    }
                )
            await websocket.close()
            return

        for phase in progress_phases:
            await websocket.send_json({"type": "resolving", "phase": phase})

        dispatch_mode = None
        try:
            # Enqueue before committing the turn. Workers wait for the source
            # row to become visible, while a queue outage leaves no durable
            # turn or quota charge behind.
            dispatch_mode = enqueue_scene_images(session.id, scene, user.id)
            db.commit()
        except JobQueueUnavailable:
            db.rollback()
            cancel_job(dispatch_mode)
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Background job queue unavailable; job was not scheduled",
                    "error_kind": "queue_unavailable",
                    "recoverable": True,
                }
            )
            await websocket.close(code=4503)
            return
        except Exception:
            db.rollback()
            cancel_job(dispatch_mode)
            raise
        record_wargame_turn("decide")

        await websocket.send_json(
            {
                "type": "turn_ready",
                "scene": scene.model_dump(mode="json"),
            }
        )

        if scene.outcome:
            db.refresh(session)
            latest_turn = (
                db.query(GameTurn)
                .filter(GameTurn.session_id == session.id)
                .order_by(GameTurn.turn_number.desc())
                .first()
            )
            await alert_broadcaster.broadcast(
                {
                    "type": "wargame_complete",
                    "user_id": connected_user_id,
                    "session_id": str(session.id),
                    "title": _session_title(session, latest_turn),
                    "outcome": scene.outcome,
                }
            )

    except WebSocketDisconnect:
        logger.info(
            "Wargame WS disconnected",
            extra={
                "session_id": session_id,
                "user_id": connected_user_id,
                "disconnect_reason": "client_disconnect",
            },
        )
    except Exception as exc:
        if _is_llm_failure(exc):
            logger.error(
                "Wargame WS LLM failure",
                extra={
                    "session_id": session_id,
                    "user_id": connected_user_id,
                    "error_kind": _friendly_error(exc).get("error_kind"),
                },
                exc_info=True,
            )
            await websocket.send_json(_friendly_error(exc))
        else:
            logger.exception(
                "Wargame WS unhandled error",
                extra={"session_id": session_id, "user_id": connected_user_id},
            )
            await websocket.send_json(
                {
                    "type": "error",
                    "message": format_llm_error_for_user(exc)
                    if isinstance(exc, RuntimeError)
                    else (str(exc) or "An unexpected error occurred"),
                    "recoverable": False,
                }
            )
    finally:
        if connected_user_id is not None:
            logger.info(
                "Wargame WS session ended",
                extra={"session_id": session_id, "user_id": connected_user_id},
            )
        db.close()
