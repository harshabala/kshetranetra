from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ScenarioCreate(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=10000)


class ScenarioResponse(BaseModel):
    id: UUID
    prompt_text: str
    status: str
    time_resolution: str
    world_state_snapshot: dict | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ScenarioConfig(BaseModel):
    """Output schema for the Scenario Parser LLM agent."""

    countries: list[dict]
    trigger_event: str
    conflict_type: str
    geographic_scope: dict
    implied_alliances: list[dict]
    time_horizon_days: int
    time_resolution: str


class WorldState(BaseModel):
    """Frozen world state snapshot."""

    as_of: str
    actors: list[dict]
    relationships: list[dict]
    geography: dict
    recent_context: str
