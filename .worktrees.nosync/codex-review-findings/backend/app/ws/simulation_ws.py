import json
import uuid
from datetime import datetime, timezone
import logging

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import SimulationStartControl
from app.services.map_layer_extractor import extract_map_layers
from app.services.simulation_runner import normalize_run_profile
from app.services.playback import normalize_step_payload
from app.services.scenario_parser import ScenarioParser
from app.services.simulation_runner import SimulationRunner
from app.services.changelog import record_change
from app.services.world_state_builder import WorldStateBuilder

logger = logging.getLogger(__name__)


async def simulation_websocket(websocket: WebSocket, scenario_id: str):
    await websocket.accept()
    db = SessionLocal()
    scenario: Scenario | None = None
    run: SimulationRun | None = None

    try:
        scenario = db.get(Scenario, uuid.UUID(scenario_id))
        if not scenario:
            await websocket.send_json({"type": "error", "message": "Scenario not found"})
            await websocket.close()
            return

        stored_snapshot = dict(scenario.world_state_snapshot or {})
        branch_context = stored_snapshot.get("_branch") if stored_snapshot else None
        config = stored_snapshot.get("_scenario_config")
        parser = ScenarioParser()

        if config and scenario.status in {"ready", "running"}:
            world_state = _strip_snapshot_metadata(stored_snapshot)
            await websocket.send_json({"type": "enrichment_complete", "world_state_summary": {
                "actors": [a["country"]["name"] for a in world_state.get("actors", [])],
                "total_forces": sum(len(a.get("forces", [])) for a in world_state.get("actors", [])),
            }})
        else:
            await websocket.send_json({"type": "enrichment_step", "step": "parsing", "detail": "Parsing scenario prompt..."})
            config = parser.parse(scenario.prompt_text)

            if not config.get("valid", True):
                await websocket.send_json({"type": "error", "message": config.get("reason", "Invalid scenario"), "recoverable": False})
                await websocket.close()
                return

            await websocket.send_json({"type": "enrichment_step", "step": "parsed", "detail": f"{len(config['countries'])} actors identified"})

            await websocket.send_json({"type": "enrichment_step", "step": "building_world_state", "detail": "Loading forces and geography..."})
            builder = WorldStateBuilder(db)
            world_state = builder.build(config)

            scenario.world_state_snapshot = {
                **world_state,
                "_scenario_config": config,
            }
            scenario.time_resolution = config.get("time_resolution", "day")
            scenario.status = "ready"
            db.commit()

        world_state = _strip_snapshot_metadata(dict(scenario.world_state_snapshot or world_state))
        branch_context = (scenario.world_state_snapshot or {}).get("_branch")

        # Phase 3: Send briefing
        await websocket.send_json({"type": "briefing", "data": {
            "config": config,
            "world_state": world_state,
        }})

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
        total_steps = _scaled_time_horizon(config.get("time_horizon_days", 30), run_profile["tempo"])
        previous_events = [normalize_step_payload(step) for step in (branch_context or {}).get("previous_steps", [])]
        branch_from_step = int((branch_context or {}).get("branch_from_step", 0))
        start_step = branch_from_step + 1 if previous_events else 1

        if previous_events:
            for step in previous_events:
                await websocket.send_json({"type": "simulation_event", "data": step, "historical": True})

        if total_steps < start_step:
            total_steps = start_step + 5

        for step in range(start_step, total_steps + 1):
            step_result = runner.run_step(world_state, step, previous_events, run_profile)

            for event_data in step_result.get("events", []):
                location = event_data.get("location")
                location_wkt = f"POINT({location['lng']} {location['lat']})" if location else None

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
        event_count = db.query(SimulationEvent).filter(SimulationEvent.run_id == run.id).count()
        record_change(db, scenario.id, "simulation_completed", f"Simulation completed with {event_count} events", {"run_id": str(run.id), "total_steps": total_steps})
        db.commit()

        await websocket.send_json({"type": "simulation_complete", "outcome_summary": run.outcome_summary, "run_id": str(run.id)})

    except WebSocketDisconnect:
        _mark_run_failed(
            db,
            scenario,
            run,
            "Client disconnected before simulation completed",
        )
    except Exception as e:
        _mark_run_failed(db, scenario, run, str(e))
        try:
            await websocket.send_json({"type": "error", "message": str(e), "recoverable": False})
        except Exception:
            logger.exception("Failed to send websocket error for scenario %s", scenario_id)
    finally:
        db.close()


def _strip_snapshot_metadata(snapshot: dict) -> dict:
    return {key: value for key, value in snapshot.items() if not key.startswith("_")}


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
    return max(5, int(round(base_steps * multiplier)))


def _mark_run_failed(
    db: Session,
    scenario: Scenario | None,
    run: SimulationRun | None,
    reason: str,
) -> None:
    if scenario is None or run is None or run.completed_at is not None:
        db.rollback()
        return

    try:
        db.rollback()
        scenario.status = "failed"
        run.completed_at = datetime.now(timezone.utc)
        run.outcome_summary = {"error": reason}
        record_change(
            db,
            scenario.id,
            "simulation_failed",
            "Simulation failed before completion",
            {"run_id": str(run.id), "reason": reason},
        )
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to persist failed simulation state for run %s", getattr(run, "id", None))
