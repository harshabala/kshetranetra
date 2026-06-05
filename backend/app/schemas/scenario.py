from datetime import datetime
from typing import Optional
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


class CountrySchema(BaseModel):
    iso_code: str
    role: Optional[str] = None
    name: Optional[str] = None

class AllianceSchema(BaseModel):
    countries: list[str]
    type: str

class GeographicScopeSchema(BaseModel):
    primary_theaters: Optional[list[str]] = None
    region: Optional[str] = None

class ScenarioConfig(BaseModel):
    """Output schema for the Scenario Parser LLM agent."""

    countries: list[CountrySchema]
    trigger_event: str
    conflict_type: str
    geographic_scope: GeographicScopeSchema
    implied_alliances: list[AllianceSchema]
    time_horizon_days: int
    time_resolution: str


class CountryStateSchema(BaseModel):
    iso_code: str
    name: str
    gdp_usd: Optional[float] = None
    defense_budget_usd: Optional[float] = None
    population: Optional[int] = None

class ForceSchema(BaseModel):
    domain: str
    category: str
    equipment_name: str
    count: int
    quality_score: float

class ActorSchema(BaseModel):
    country: CountryStateSchema
    role: str
    forces: list[ForceSchema]

class RelationshipSchema(BaseModel):
    country_a: str
    country_b: str
    rel_type: str
    hostility_score: float

class WorldState(BaseModel):
    """Frozen world state snapshot."""

    as_of: str
    actors: list[ActorSchema]
    relationships: list[RelationshipSchema]
    geography: dict
    recent_context: str
