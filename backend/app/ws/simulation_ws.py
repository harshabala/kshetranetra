import asyncio
import json
import logging
import uuid
from datetime import datetime, timezone

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.schemas.simulation import SimulationStartControl
from app.services.alert_broadcaster import alert_broadcaster
from app.services.auth_service import AuthService
from app.services.map_layer_extractor import extract_map_layers
from app.services.simulation_runner import normalize_run_profile
from app.services.playback import normalize_step_payload
from app.services.scenario_parser import ScenarioParser
from app.services.llm_health import format_llm_error_for_user
from app.services.simulation_runner import SimulationRunner
from app.services.changelog import record_change
from app.services.world_state_builder import WorldStateBuilder
from app.middleware.rate_limit import allow_llm_action
from app.services.usage_limits import UsageKind, UsageLimitExceeded, consume

logger = logging.getLogger(__name__)


def _friendly_error(exc: Exception) -> dict:
    """Map internal exceptions to client-safe WebSocket error payloads."""
    message = str(exc)
    if isinstance(exc, TimeoutError):
        return {
            "type": "error",
            "message": "The simulation engine timed out. Try again or switch to a faster model.",
            "recoverable": True,
            "error_kind": "llm_timeout",
        }
    if isinstance(exc, ValueError) and "Failed to get valid JSON" in message:
        return {
            "type": "error",
            "message": "The model returned an invalid response. Try again or use a different model.",
            "recoverable": True,
            "error_kind": "llm_parse_error",
        }
    if isinstance(exc, RuntimeError) and "LLM" in message:
        lower = message.lower()
        if any(token in lower for token in ("quota", "rate limit", "ratelimit", "429")):
            return {
                "type": "error",
                "message": format_llm_error_for_user(exc),
                "recoverable": True,
                "error_kind": "llm_quota",
            }
        if "API error" in message:
            return {
                "type": "error",
                "message": format_llm_error_for_user(exc),
                "recoverable": True,
                "error_kind": "llm_api_error",
            }
        return {
            "type": "error",
            "message": format_llm_error_for_user(exc),
            "recoverable": True,
            "error_kind": "llm_error",
        }
    return {
        "type": "error",
        "message": message or "An unexpected error occurred",
        "recoverable": False,
        "error_kind": "internal_error",
    }


def _is_llm_failure(exc: Exception) -> bool:
    if isinstance(exc, TimeoutError):
        return True
    message = str(exc)
    if isinstance(exc, ValueError) and "Failed to get valid JSON" in message:
        return True
    return isinstance(exc, RuntimeError) and "LLM" in message


async def _authenticate_websocket(websocket: WebSocket, db: Session) -> User | None:
    token = websocket.query_params.get("token")
    if not token:
        await websocket.send_json(
            {"type": "error", "message": "Authentication required"}
        )
        await websocket.close(code=4001)
        return None

    payload = AuthService.decode_access_token(token)
    if not payload:
        await websocket.send_json({"type": "error", "message": "Invalid token"})
        await websocket.close(code=4001)
        return None

    user_id = payload.get("sub")
    if not user_id:
        await websocket.send_json({"type": "error", "message": "Invalid token payload"})
        await websocket.close(code=4001)
        return None

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active or not AuthService.token_is_current(payload, user):
        await websocket.send_json(
            {"type": "error", "message": "User not found or inactive"}
        )
        await websocket.close(code=4001)
        return None

    return user


async def _charge_llm_call(websocket: WebSocket, db: Session, user: User) -> bool:
    """Charge one War Room LLM call against the user's (and global) daily cap.

    Returns False after telling the client when the budget is exhausted.
    """
    try:
        consume(db, user.id, UsageKind.LLM_TURN)
        db.commit()
        return True
    except UsageLimitExceeded as exc:
        db.rollback()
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
        return False


async def _within_llm_burst_limit(websocket: WebSocket, user: User) -> bool:
    if await allow_llm_action(f"user:{user.id}", settings.rate_limit_llm_per_minute):
        return True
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
    return False


async def simulation_websocket(websocket: WebSocket, scenario_id: str):
    await websocket.accept()
    db = SessionLocal()
    connected_user_id: str | None = None

    try:
        user = await _authenticate_websocket(websocket, db)
        if not user:
            return
        connected_user_id = str(user.id)
        logger.info(
            "Simulation WS connected",
            extra={
                "scenario_id": scenario_id,
                "user_id": connected_user_id,
            },
        )

        try:
            scenario_uuid = uuid.UUID(scenario_id)
        except ValueError:
            await websocket.send_json(
                {"type": "error", "message": "Invalid scenario id"}
            )
            await websocket.close(code=4400)
            return

        scenario = db.get(Scenario, scenario_uuid)
        if not scenario:
            await websocket.send_json(
                {"type": "error", "message": "Scenario not found"}
            )
            await websocket.close(code=4004)
            return

        # Same rule as the REST ownership check: an ownerless scenario is not
        # public, it is admin-only.
        if user.role != "admin" and (
            scenario.user_id is None or str(scenario.user_id) != str(user.id)
        ):
            await websocket.send_json({"type": "error", "message": "Not authorized"})
            await websocket.close(code=4003)
            return

        stored_snapshot = dict(scenario.world_state_snapshot or {})
        branch_context = stored_snapshot.get("_branch") if stored_snapshot else None
        config = stored_snapshot.get("_scenario_config")
        parser = ScenarioParser()

        if config and scenario.status in {"ready", "running"}:
            world_state = _strip_snapshot_metadata(stored_snapshot)
            await websocket.send_json(
                {
                    "type": "enrichment_complete",
                    "world_state_summary": {
                        "actors": [
                            a["country"]["name"] for a in world_state.get("actors", [])
                        ],
                        "total_forces": sum(
                            len(a.get("forces", []))
                            for a in world_state.get("actors", [])
                        ),
                    },
                }
            )
        else:
            await websocket.send_json(
                {
                    "type": "enrichment_step",
                    "step": "parsing",
                    "detail": "Parsing scenario prompt...",
                }
            )
            if not await _within_llm_burst_limit(websocket, user):
                return
            if not await _charge_llm_call(websocket, db, user):
                return
            try:
                # Blocking LLM call: keep it off the event loop.
                config = await asyncio.to_thread(parser.parse, scenario.prompt_text)
            except Exception as exc:
                if _is_llm_failure(exc):
                    logger.error(
                        "Simulation WS LLM failure during scenario parse",
                        extra={
                            "scenario_id": scenario_id,
                            "user_id": connected_user_id,
                            "error_kind": _friendly_error(exc).get("error_kind"),
                        },
                        exc_info=True,
                    )
                    await websocket.send_json(_friendly_error(exc))
                    await websocket.close()
                    return
                raise

            if not config.get("valid", True):
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": config.get("reason", "Invalid scenario"),
                        "recoverable": False,
                    }
                )
                await websocket.close()
                return

            await websocket.send_json(
                {
                    "type": "enrichment_step",
                    "step": "parsed",
                    "detail": f"{len(config['countries'])} actors identified",
                }
            )

            await websocket.send_json(
                {
                    "type": "enrichment_step",
                    "step": "building_world_state",
                    "detail": "Loading forces and geography...",
                }
            )
            builder = WorldStateBuilder(db)
            world_state = builder.build(config)

            scenario.world_state_snapshot = {
                **world_state,
                "_scenario_config": config,
            }
            scenario.time_resolution = config.get("time_resolution", "day")
            scenario.status = "ready"
            db.commit()

        world_state = _strip_snapshot_metadata(
            dict(scenario.world_state_snapshot or world_state)
        )
        branch_context = (scenario.world_state_snapshot or {}).get("_branch")

        # Phase 3: Send briefing
        await websocket.send_json(
            {
                "type": "briefing",
                "data": {
                    "config": config,
                    "world_state": world_state,
                },
            }
        )

        # Wait for client to send "start" command
        run_profile = {"tempo": "balanced", "intensity": "balanced"}
        while True:
            msg = await websocket.receive_json()
            if msg.get("type") == "control" and msg.get("action") == "start":
                try:
                    control = SimulationStartControl.model_validate(msg)
                    run_profile = normalize_run_profile(control.profile.model_dump())
                except Exception:
                    run_profile = {"tempo": "balanced", "intensity": "balanced"}
                break

        if not await _within_llm_burst_limit(websocket, user):
            return

        # Phase 4: Run simulation
        scenario.status = "running"
        record_change(db, scenario.id, "simulation_started", "Simulation started")
        db.commit()

        run = SimulationRun(
            scenario_id=scenario.id,
            run_number=_next_run_number(db, scenario.id),
            llm_provider=f"{settings.llm_provider}/{settings.llm_model}",
        )
        db.add(run)
        db.commit()
        db.refresh(run)

        runner = SimulationRunner()
        total_steps = _scaled_time_horizon(
            config.get("time_horizon_days", 30), run_profile["tempo"]
        )
        previous_events = [
            normalize_step_payload(step)
            for step in (branch_context or {}).get("previous_steps", [])
        ]
        branch_from_step = int((branch_context or {}).get("branch_from_step", 0))
        start_step = branch_from_step + 1 if previous_events else 1

        if previous_events:
            for step in previous_events:
                await websocket.send_json(
                    {"type": "simulation_event", "data": step, "historical": True}
                )

        if total_steps < start_step:
            total_steps = start_step + 5

        for step in range(start_step, total_steps + 1):
            if not await _charge_llm_call(websocket, db, user):
                return
            try:
                step_result = await asyncio.to_thread(
                    runner.run_step, world_state, step, previous_events, run_profile
                )
            except Exception as exc:
                if _is_llm_failure(exc):
                    logger.error(
                        "Simulation WS LLM failure during simulation step",
                        extra={
                            "scenario_id": scenario_id,
                            "user_id": connected_user_id,
                            "step_number": step,
                            "error_kind": _friendly_error(exc).get("error_kind"),
                        },
                        exc_info=True,
                    )
                    await websocket.send_json(_friendly_error(exc))
                    await websocket.close()
                    return
                raise

            for event_data in step_result.get("events", []):
                location = event_data.get("location")
                location_wkt = (
                    f"POINT({location['lng']} {location['lat']})" if location else None
                )

                db_event = SimulationEvent(
                    run_id=run.id,
                    step_number=step,
                    event_type=event_data["event_type"],
                    description=event_data["description"],
                    location=location_wkt,
                    data=event_data,
                    sim_time=step_result.get("sim_time", f"Day {step}"),
                )
                db.add(db_event)
                extract_map_layers(db, run.id, step, event_data)

            db.commit()
            previous_events.append(step_result)

            await websocket.send_json({"type": "simulation_event", "data": step_result})

        # Complete
        run.total_steps = total_steps
        run.completed_at = datetime.now(timezone.utc)
        run.outcome_summary = step_result.get("state_update", {})
        scenario.status = "complete"
        event_count = (
            db.query(SimulationEvent).filter(SimulationEvent.run_id == run.id).count()
        )
        record_change(
            db,
            scenario.id,
            "simulation_completed",
            f"Simulation completed with {event_count} events",
            {"run_id": str(run.id), "total_steps": total_steps},
        )
        db.commit()

        await websocket.send_json(
            {
                "type": "simulation_complete",
                "user_id": connected_user_id,
                "outcome_summary": run.outcome_summary,
                "run_id": str(run.id),
            }
        )

        await alert_broadcaster.broadcast(
            {
                "type": "simulation_complete",
                "user_id": connected_user_id,
                "scenario": _scenario_display_name(scenario, config),
                "outcome": _format_simulation_outcome(run.outcome_summary),
                "severity": "info",
            }
        )

    except WebSocketDisconnect:
        logger.info(
            "Simulation WS disconnected",
            extra={
                "scenario_id": scenario_id,
                "user_id": connected_user_id,
                "disconnect_reason": "client_disconnect",
            },
        )
    except Exception as e:
        if _is_llm_failure(e):
            logger.error(
                "Simulation WS LLM failure",
                extra={
                    "scenario_id": scenario_id,
                    "user_id": connected_user_id,
                    "error_kind": _friendly_error(e).get("error_kind"),
                },
                exc_info=True,
            )
            await websocket.send_json(_friendly_error(e))
        else:
            logger.exception(
                "Simulation WS unhandled error",
                extra={"scenario_id": scenario_id, "user_id": connected_user_id},
            )
            await websocket.send_json(_friendly_error(e))
    finally:
        if connected_user_id is not None:
            logger.info(
                "Simulation WS session ended",
                extra={
                    "scenario_id": scenario_id,
                    "user_id": connected_user_id,
                },
            )
        db.close()


def _strip_snapshot_metadata(snapshot: dict) -> dict:
    return {key: value for key, value in snapshot.items() if not key.startswith("_")}


def _scenario_display_name(scenario: Scenario, config: dict | None) -> str:
    title = (config or {}).get("title")
    if title:
        return str(title)
    text = scenario.prompt_text.strip()
    if len(text) <= 80:
        return text
    return f"{text[:80]}..."


def _format_simulation_outcome(outcome_summary: dict | None) -> str:
    if not outcome_summary:
        return "completed"
    narrative = outcome_summary.get("narrative_summary")
    if narrative:
        text = str(narrative).strip()
        if len(text) <= 120:
            return text
        return f"{text[:120]}..."
    tension = outcome_summary.get("tension_level")
    if tension is not None:
        return f"tension level {tension}"
    return "completed"


def _next_run_number(db: Session, scenario_id) -> int:
    existing = (
        db.query(SimulationRun)
        .filter(SimulationRun.scenario_id == scenario_id)
        .order_by(SimulationRun.run_number.desc())
        .first()
    )
    return (existing.run_number + 1) if existing else 1


def _scaled_time_horizon(base_steps: int, tempo: str) -> int:
    multiplier = {
        "fast": 0.75,
        "balanced": 1.0,
        "deliberate": 1.25,
    }.get(tempo, 1.0)
    # The horizon comes from LLM-parsed user input; every step is an LLM call,
    # so clamp it to the operator's configured ceiling.
    return min(settings.max_simulation_steps, max(5, int(round(base_steps * multiplier))))
