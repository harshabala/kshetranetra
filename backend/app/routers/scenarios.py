from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.changelog import ScenarioChangeLog
from app.models.chat import ChatMessage, UserNote
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.schemas.scenario import ScenarioCreate, ScenarioResponse
from app.schemas.simulation import ScenarioPlaybackResponse
from app.services.changelog import record_change
from app.services.playback import build_step_payloads

router = APIRouter(tags=["scenarios"])


def _check_scenario_ownership(scenario: Scenario, user: User) -> None:
    if (
        scenario.user_id
        and str(scenario.user_id) != str(user.id)
        and user.role != "admin"
    ):
        raise HTTPException(
            status_code=403, detail="Not authorized to access this scenario"
        )


@router.post("/scenarios", response_model=ScenarioResponse)
def create_scenario(
    body: ScenarioCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = Scenario(
        prompt_text=body.prompt, status="enriching", user_id=current_user.id
    )
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    record_change(db, scenario.id, "created", f"Scenario created: {body.prompt[:80]}")
    db.commit()
    return scenario


@router.get("/scenarios", response_model=list[ScenarioResponse])
def list_scenarios(
    status: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Scenario)
    if status:
        query = query.filter(Scenario.status == status)
    return query.order_by(Scenario.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/scenarios/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(
    scenario_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    _check_scenario_ownership(scenario, current_user)
    return scenario


@router.get("/scenarios/{scenario_id}/difficulty")
def get_scenario_difficulty(
    scenario_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    _check_scenario_ownership(scenario, current_user)

    from app.services.difficulty_analyzer import analyze_scenario_difficulty

    world_state = scenario.world_state_snapshot or {}
    return analyze_scenario_difficulty(world_state)


@router.get(
    "/scenarios/{scenario_id}/playback", response_model=ScenarioPlaybackResponse
)
def get_scenario_playback(
    scenario_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    _check_scenario_ownership(scenario, current_user)

    run = (
        db.query(SimulationRun)
        .filter(SimulationRun.scenario_id == scenario_id)
        .order_by(SimulationRun.run_number.desc(), SimulationRun.started_at.desc())
        .first()
    )
    if not run:
        raise HTTPException(
            status_code=404, detail="No simulation run found for scenario"
        )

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
def clone_scenario(
    scenario_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    source = db.get(Scenario, scenario_id)
    if not source:
        raise HTTPException(status_code=404, detail="Scenario not found")
    _check_scenario_ownership(source, current_user)

    clone = Scenario(
        prompt_text=source.prompt_text,
        time_resolution=source.time_resolution,
        world_state_snapshot=source.world_state_snapshot,
        status="draft",
        user_id=current_user.id,
    )
    db.add(clone)
    db.commit()
    db.refresh(clone)
    record_change(
        db,
        clone.id,
        "cloned",
        f"Cloned from scenario {scenario_id}",
        {"source_scenario_id": str(scenario_id)},
    )
    record_change(
        db,
        scenario_id,
        "cloned",
        f"Scenario cloned as {clone.id}",
        {"clone_scenario_id": str(clone.id)},
    )
    db.commit()
    return clone


@router.delete("/scenarios/{scenario_id}", status_code=204)
def delete_scenario(
    scenario_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    _check_scenario_ownership(scenario, current_user)

    # Collect all run IDs for this scenario
    run_ids = [
        r.id
        for r in db.query(SimulationRun.id)
        .filter(SimulationRun.scenario_id == scenario_id)
        .all()
    ]

    if run_ids:
        # Delete map layer data (FK → simulation_runs)
        db.query(ForcePosition).filter(ForcePosition.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(SupplyLine).filter(SupplyLine.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )
        db.query(AirDefenseZone).filter(AirDefenseZone.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )

        # Delete simulation events (FK → simulation_runs)
        db.query(SimulationEvent).filter(SimulationEvent.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )

        # Delete chat messages (FK → simulation_runs)
        db.query(ChatMessage).filter(ChatMessage.run_id.in_(run_ids)).delete(
            synchronize_session=False
        )

        # Delete simulation runs
        db.query(SimulationRun).filter(SimulationRun.scenario_id == scenario_id).delete(
            synchronize_session=False
        )

    # Delete changelog entries (FK → scenarios)
    db.query(ScenarioChangeLog).filter(
        ScenarioChangeLog.scenario_id == scenario_id
    ).delete(synchronize_session=False)

    # Delete user notes (FK → scenarios)
    db.query(UserNote).filter(UserNote.scenario_id == scenario_id).delete(
        synchronize_session=False
    )

    # Delete the scenario itself
    db.delete(scenario)
    db.commit()

    return Response(status_code=204)
