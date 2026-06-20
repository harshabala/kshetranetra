from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RunCreate(BaseModel):
    time_resolution: str = "day"


class SimulationRunProfile(BaseModel):
    tempo: Literal["fast", "balanced", "deliberate"] = "balanced"
    intensity: Literal["low", "balanced", "high"] = "balanced"


class SimulationStartControl(BaseModel):
    type: Literal["control"]
    action: Literal["start"]
    profile: SimulationRunProfile = SimulationRunProfile()


class RunResponse(BaseModel):
    id: UUID
    scenario_id: UUID
    run_number: int
    total_steps: int | None
    outcome_summary: dict | None
    llm_provider: str | None
    started_at: datetime
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class SimulationEventResponse(BaseModel):
    id: UUID
    step_number: int
    event_type: str
    description: str
    location: dict | None = None
    data: dict | None
    sim_time: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StepStateUpdate(BaseModel):
    force_changes: list[dict]
    tension_level: int
    narrative_summary: str


class SimulationStepResponse(BaseModel):
    step_number: int
    sim_time: str
    events: list[dict]
    state_update: StepStateUpdate


class ScenarioPlaybackResponse(BaseModel):
    run: RunResponse
    steps: list[SimulationStepResponse]


class ReportResponse(BaseModel):
    filename: str
    content: str


class RunSummary(BaseModel):
    id: UUID
    scenario_id: UUID
    created_at: datetime
    total_steps: int | None

    model_config = ConfigDict(from_attributes=True)


class ComparisonDiffSummary(BaseModel):
    divergence_step: int | None
    shared_event_count: int
    divergent_a_count: int
    divergent_b_count: int
    summary: str


class BranchComparisonResponse(BaseModel):
    run_a: RunSummary
    run_b: RunSummary
    shared_events: list[SimulationEventResponse]
    divergent_events_a: list[SimulationEventResponse]
    divergent_events_b: list[SimulationEventResponse]
    diff_summary: ComparisonDiffSummary


class ShareResponse(BaseModel):
    share_url: str


class SharedBriefingResponse(BaseModel):
    scenario_prompt: str
    scenario_status: str
    time_resolution: str
    run_number: int
    started_at: datetime
    completed_at: datetime | None
    outcome_summary: dict | None
    events: list[SimulationEventResponse]
