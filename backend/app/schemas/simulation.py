from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class RunCreate(BaseModel):
    time_resolution: str = "day"


class RunResponse(BaseModel):
    id: UUID
    scenario_id: UUID
    run_number: int
    total_steps: int | None
    outcome_summary: dict | None
    llm_provider: str | None
    started_at: datetime
    completed_at: datetime | None

    class Config:
        from_attributes = True


class SimulationEventResponse(BaseModel):
    id: UUID
    step_number: int
    event_type: str
    description: str
    location: dict | None = None
    data: dict | None
    sim_time: str
    created_at: datetime

    class Config:
        from_attributes = True
