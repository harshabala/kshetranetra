import asyncio
import logging
import uuid

from fastapi import WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.dependencies.ownership import check_game_session_ownership
from app.models.game_session import GameSession, GameTurn
from app.services.alert_broadcaster import alert_broadcaster
from app.services.job_queue import JobQueueUnavailable, cancel_job, enqueue_scene_images
from app.services.llm_health import format_llm_error_for_user
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
)
from app.services.wargame_master import WargameMaster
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

        choice_id = msg.get("choice_id")
        freetext = msg.get("freetext")
        nuclear_release_confirmed = bool(msg.get("nuclear_release_confirmed", False))

        if not choice_id and not freetext:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "choice_id or freetext is required",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return
        if choice_id and freetext:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Provide choice_id or freetext, not both",
                    "recoverable": False,
                }
            )
            await websocket.close(code=4400)
            return

        try:
            check_can_consume(db, user.id, UsageKind.LLM_TURN)
        except UsageLimitExceeded as exc:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": exc.message,
                    "error_kind": "rate_limited",
                    "retry_after": exc.retry_after_seconds(),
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

        master = WargameMaster()
        try:
            scene = master.resolve_turn(
                db,
                session=session,
                choice_id=choice_id,
                freetext=freetext,
                nuclear_release_confirmed=nuclear_release_confirmed,
                on_progress=on_progress,
            )
        except ValueError as exc:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": str(exc),
                    "recoverable": True,
                }
            )
            await websocket.close(code=4400)
            return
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
                payload = _friendly_error(exc)
                await websocket.send_json(payload)
            else:
                logger.exception(
                    "Wargame WS unhandled error",
                    extra={"session_id": session_id, "user_id": connected_user_id},
                )
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": str(exc) or "An unexpected error occurred",
                        "recoverable": False,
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
            consume(db, user.id, UsageKind.LLM_TURN)
            db.commit()
        except UsageLimitExceeded as exc:
            db.rollback()
            cancel_job(dispatch_mode)
            await websocket.send_json(
                {
                    "type": "error",
                    "message": exc.message,
                    "error_kind": "rate_limited",
                    "retry_after": exc.retry_after_seconds(),
                    "recoverable": True,
                }
            )
            await websocket.close(code=4429)
            return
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
