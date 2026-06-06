from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class BatchRunCreate(BaseModel):
    scenario_id: UUID
    run_count: int = Field(default=5, ge=2, le=10)


class BatchRunResponse(BaseModel):
    id: UUID
    scenario_id: UUID
    user_id: UUID
    run_count: int
    status: str
    child_run_ids: list[str]
    summary: dict | None
    created_at: datetime
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class BatchRunSummary(BaseModel):
    id: UUID
    scenario_id: UUID
    run_count: int
    status: str
    created_at: datetime
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)