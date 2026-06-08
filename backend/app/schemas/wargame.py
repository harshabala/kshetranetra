from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


IntensityLevel = Literal["low", "medium", "high", "critical"]
DomainType = Literal[
    "land", "air", "naval", "cyber", "space", "nuclear", "diplomacy", "economic"
]
RiskLevel = Literal["low", "medium", "high"]
OutcomeType = Literal["victory", "defeat", "stalemate", "catastrophe"]
ImageSlot = Literal["hero", "inset", "thumbnail"]
ImageType = Literal[
    "map_brief", "combat_moment", "satellite", "nuclear", "newsroom", "mission_loading"
]
ImageGenerationStatus = Literal[
    "pending", "ready", "failed", "skipped", "budget_exceeded"
]


class Choice(BaseModel):
    id: str
    label: str
    domain: DomainType | str
    risk: RiskLevel | str
    description: str


class MapHighlight(BaseModel):
    region: str
    coords: tuple[float, float] | list[float] = Field(..., min_length=2, max_length=2)
    intensity: IntensityLevel
    label: str
    why: str


class MapState(BaseModel):
    """Map camera target and per-turn tactical highlights (§4 Scene schema)."""

    focus_region: str
    highlights: list[MapHighlight] = Field(..., min_length=1, max_length=6)


class ForceStatus(BaseModel):
    readiness: float = Field(..., ge=0.0, le=1.0)
    losses: list[str] = Field(default_factory=list)
    notable: str = ""


class LoadingBrief(BaseModel):
    text: str
    image_prompt_hint: str


class ImageRequest(BaseModel):
    slot: ImageSlot
    type: ImageType
    prompt_hint: str


class SceneVisuals(BaseModel):
    loading_brief: LoadingBrief
    image_requests: list[ImageRequest] = Field(default_factory=list)
    image_status: dict[str, ImageGenerationStatus | str] = Field(default_factory=dict)


class Scene(BaseModel):
    """Canonical turn/scene contract emitted by the game master (§4)."""

    turn: int = Field(..., ge=1)
    sim_time: str
    situation: str
    map: MapState
    active_domains: list[DomainType | str] = Field(..., min_length=1, max_length=4)
    escalation_level: int = Field(..., ge=1, le=10)
    forces_status: dict[str, ForceStatus]
    choices: list[Choice] = Field(default_factory=list, max_length=4)
    allow_freetext: bool = True
    outcome: Optional[OutcomeType] = None
    score_delta: int = 0
    visuals: SceneVisuals
    video_prompt: str


# Alias used in plan/docs
Turn = Scene


class GameStateSnapshot(BaseModel):
    """Persisted adjudication state between turns."""

    scenario_config: dict
    world_state: dict
    player_side: str
    cumulative_score: int = 0
    scenario_title: str = ""


class WargameStartRequest(BaseModel):
    scenario_id: Optional[UUID] = None
    prompt: Optional[str] = Field(default=None, min_length=1, max_length=10000)
    player_side: str = Field(..., min_length=2, max_length=3)


class WargameDecideRequest(BaseModel):
    choice_id: Optional[str] = None
    freetext: Optional[str] = Field(default=None, max_length=2000)


class GameSessionResponse(BaseModel):
    id: UUID
    user_id: UUID
    scenario_id: Optional[UUID]
    player_side: str
    status: str
    current_turn: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class GameTurnRecord(BaseModel):
    id: UUID
    session_id: UUID
    turn_number: int
    parent_turn_id: Optional[UUID]
    scene: Scene
    player_decision: Optional[str]
    resolved_state: Optional[GameStateSnapshot] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WargameStartResponse(BaseModel):
    session_id: UUID
    session: GameSessionResponse
    turn: Scene


class WargameDetailResponse(BaseModel):
    session: GameSessionResponse
    current_turn: Optional[Scene] = None
    resolved_state: Optional[GameStateSnapshot] = None


class WargameTurnsResponse(BaseModel):
    session_id: UUID
    turns: list[GameTurnRecord]


class WargameImageStatusResponse(BaseModel):
    session_id: UUID
    turn: int
    image_status: dict[str, str]