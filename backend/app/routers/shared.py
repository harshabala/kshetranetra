import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_run
from app.models.scenario import Scenario
from app.models.user import User
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import ShareResponse, SharedBriefingResponse
from app.services.playback import serialize_simulation_event

router = APIRouter(tags=["shared"])


@router.post("/runs/{run_id}/share", response_model=ShareResponse)
def share_run(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = get_owned_run(run_id, current_user, db)

    if run.share_token:
        return ShareResponse(share_url=f"/shared/{run.share_token}")

    token = secrets.token_urlsafe(9)[:12]  # 12 URL-safe alphanumeric chars
    run.share_token = token
    db.commit()

    return ShareResponse(share_url=f"/shared/{token}")


@router.get("/shared/{token}", response_model=SharedBriefingResponse)
def get_shared_briefing(token: str, db: Session = Depends(get_db)):
    run = db.query(SimulationRun).filter(SimulationRun.share_token == token).first()
    if not run:
        raise HTTPException(status_code=404, detail="Shared briefing not found")

    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run.id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )

    return SharedBriefingResponse(
        scenario_prompt=scenario.prompt_text,
        scenario_status=scenario.status,
        time_resolution=scenario.time_resolution,
        run_number=run.run_number,
        started_at=run.started_at,
        completed_at=run.completed_at,
        outcome_summary=run.outcome_summary,
        events=[serialize_simulation_event(e) for e in events],
    )
