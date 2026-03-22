import json
import uuid
from datetime import datetime, timezone

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.services.scenario_parser import ScenarioParser
from app.services.simulation_runner import SimulationRunner
from app.services.world_state_builder import WorldStateBuilder


async def simulation_websocket(websocket: WebSocket, scenario_id: str):
    await websocket.accept()
    db = SessionLocal()

    try:
        scenario = db.get(Scenario, uuid.UUID(scenario_id))
        if not scenario:
            await websocket.send_json({"type": "error", "message": "Scenario not found"})
            await websocket.close()
            return

        # Phase 1: Parse scenario
        await websocket.send_json({"type": "enrichment_step", "step": "parsing", "detail": "Parsing scenario prompt..."})
        parser = ScenarioParser()
        config = parser.parse(scenario.prompt_text)

        if not config.get("valid", True):
            await websocket.send_json({"type": "error", "message": config.get("reason", "Invalid scenario"), "recoverable": False})
            await websocket.close()
            return

        await websocket.send_json({"type": "enrichment_step", "step": "parsed", "detail": f"{len(config['countries'])} actors identified"})

        # Phase 2: Build world state
        await websocket.send_json({"type": "enrichment_step", "step": "building_world_state", "detail": "Loading forces and geography..."})
        builder = WorldStateBuilder(db)
        world_state = builder.build(config)

        scenario.world_state_snapshot = world_state
        scenario.time_resolution = config.get("time_resolution", "day")
        scenario.status = "ready"
        db.commit()

        await websocket.send_json({"type": "enrichment_complete", "world_state_summary": {
            "actors": [a["country"]["name"] for a in world_state["actors"]],
            "total_forces": sum(len(a.get("forces", [])) for a in world_state["actors"]),
        }})

        # Phase 3: Send briefing
        await websocket.send_json({"type": "briefing", "data": {
            "config": config,
            "world_state": world_state,
        }})

        # Wait for client to send "start" command
        while True:
            msg = await websocket.receive_json()
            if msg.get("type") == "control" and msg.get("action") == "start":
                break

        # Phase 4: Run simulation
        scenario.status = "running"
        db.commit()

        run = SimulationRun(
            scenario_id=scenario.id,
            run_number=1,
            llm_provider=f"{parser.adapter.provider}/{parser.adapter.model}",
        )
        db.add(run)
        db.commit()
        db.refresh(run)

        runner = SimulationRunner()
        total_steps = config.get("time_horizon_days", 30)
        previous_events = []

        for step in range(1, total_steps + 1):
            step_result = runner.run_step(world_state, step, previous_events)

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

            db.commit()
            previous_events.append(step_result)

            await websocket.send_json({"type": "simulation_event", "data": step_result})

        # Complete
        run.total_steps = total_steps
        run.completed_at = datetime.now(timezone.utc)
        run.outcome_summary = step_result.get("state_update", {})
        scenario.status = "complete"
        db.commit()

        await websocket.send_json({"type": "simulation_complete", "outcome_summary": run.outcome_summary, "run_id": str(run.id)})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({"type": "error", "message": str(e), "recoverable": False})
    finally:
        db.close()
