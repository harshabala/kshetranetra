from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.scenario import ScenarioCreate, ScenarioResponse
from app.schemas.simulation import ScenarioPlaybackResponse
from app.services.changelog import record_change
from app.services.playback import build_step_payloads
from app.services.scenario_cleanup import delete_scenarios_with_dependencies

router = APIRouter(tags=["scenarios"])


@router.post("/scenarios", response_model=ScenarioResponse)
def create_scenario(body: ScenarioCreate, db: Session = Depends(get_db)):
    scenario = Scenario(prompt_text=body.prompt, status="enriching")
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    record_change(db, scenario.id, "created", f"Scenario created: {body.prompt[:80]}")
    db.commit()
    return scenario


@router.get("/scenarios", response_model=list[ScenarioResponse])
def list_scenarios(status: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Scenario)
    if status:
        query = query.filter(Scenario.status == status)
    return query.order_by(Scenario.created_at.desc()).all()


@router.get("/scenarios/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(scenario_id: UUID, db: Session = Depends(get_db)):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return scenario


@router.get("/scenarios/{scenario_id}/difficulty")
def get_scenario_difficulty(scenario_id: UUID, db: Session = Depends(get_db)):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    
    from app.services.difficulty_analyzer import analyze_scenario_difficulty
    world_state = scenario.world_state_snapshot or {}
    return analyze_scenario_difficulty(world_state)


@router.get("/scenarios/{scenario_id}/playback", response_model=ScenarioPlaybackResponse)
def get_scenario_playback(scenario_id: UUID, db: Session = Depends(get_db)):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    run = (
        db.query(SimulationRun)
        .filter(SimulationRun.scenario_id == scenario_id)
        .order_by(SimulationRun.run_number.desc(), SimulationRun.started_at.desc())
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="No simulation run found for scenario")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run.id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )
    scenario_snapshot = scenario.world_state_snapshot or {}
    branch_context = scenario_snapshot.get("_branch") if scenario_snapshot else None
    if branch_context:
        parent_run_id = UUID(branch_context["parent_run_id"])
        branch_from_step = int(branch_context.get("branch_from_step", 0))
        parent_events = (
            db.query(SimulationEvent)
            .filter(
                SimulationEvent.run_id == parent_run_id,
                SimulationEvent.step_number <= branch_from_step,
            )
            .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
            .all()
        )
        events = [*parent_events, *events]

    return ScenarioPlaybackResponse(
        run=run,
        steps=build_step_payloads(events),
    )


@router.post("/scenarios/{scenario_id}/clone", response_model=ScenarioResponse)
def clone_scenario(scenario_id: UUID, db: Session = Depends(get_db)):
    source = db.get(Scenario, scenario_id)
    if not source:
        raise HTTPException(status_code=404, detail="Scenario not found")

    clone = Scenario(
        prompt_text=source.prompt_text,
        time_resolution=source.time_resolution,
        world_state_snapshot=source.world_state_snapshot,
        status="draft",
    )
    db.add(clone)
    db.commit()
    db.refresh(clone)
    record_change(db, clone.id, "cloned", f"Cloned from scenario {scenario_id}", {"source_scenario_id": str(scenario_id)})
    record_change(db, scenario_id, "cloned", f"Scenario cloned as {clone.id}", {"clone_scenario_id": str(clone.id)})
    db.commit()
    return clone


@router.delete("/scenarios/{scenario_id}", status_code=204)
def delete_scenario(scenario_id: UUID, db: Session = Depends(get_db)):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    delete_scenarios_with_dependencies(db, [scenario_id])
    db.commit()

    return Response(status_code=204)
