from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import RunResponse, SimulationEventResponse

router = APIRouter(tags=["runs"])


@router.get("/runs/{run_id}", response_model=RunResponse)
def get_run(run_id: UUID, db: Session = Depends(get_db)):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.get("/runs/{run_id}/events", response_model=list[SimulationEventResponse])
def get_events(run_id: UUID, from_step: int = 0, db: Session = Depends(get_db)):
    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id, SimulationEvent.step_number >= from_step)
        .order_by(SimulationEvent.step_number)
        .all()
    )
    return events
