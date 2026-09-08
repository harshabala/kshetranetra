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
    "pending", "ready", "failed", "skipped", "budget_exceeded", "art_unavailable"
]
ConfidenceLabel = Literal["high", "medium", "low", "unknown"]


class ScenarioPackRef(BaseModel):
    """Immutable reference to a versioned curated scenario pack."""

    slug: str = Field(..., min_length=1, max_length=128, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    version: int = Field(..., ge=1)


class LearningCheckAnswer(BaseModel):
    """A learner-facing answer choice without the authored answer key."""

    id: str = Field(..., min_length=1, max_length=160)
    label: str = Field(..., min_length=1, max_length=240)


class LearningCheckPrompt(BaseModel):
    """The authored question and answer choices for a completed tutorial."""

    available: bool = True
    question: str = Field(..., min_length=1, max_length=600)
    answers: list[LearningCheckAnswer] = Field(..., min_length=2, max_length=4)
    takeaway: str | None = Field(default=None, max_length=900)
    submitted: bool = False
    selected_answer_id: str | None = Field(default=None, max_length=160)
    correct: bool | None = None
    feedback: str | None = Field(default=None, max_length=600)
    reflection: str | None = Field(default=None, max_length=2000)


class LearningCheckSubmitRequest(BaseModel):
    """The only learner-provided fields accepted by the learning-check endpoint."""

    answer_id: str = Field(..., min_length=1, max_length=160)
    reflection: str | None = Field(default=None, max_length=2000)


class LearningCheckResponse(BaseModel):
    """The server-scored result of a one-time learning-check submission."""

    submitted: bool = True
    selected_answer_id: str
    correct: bool
    feedback: str = Field(..., min_length=1, max_length=600)
    takeaway: str = Field(..., min_length=1, max_length=900)
    reflection: str | None = Field(default=None, max_length=2000)


class WargameLearningAggregate(BaseModel):
    """Aggregate-only private-beta learning outcomes for one scenario version."""

    scenario_pack_slug: str
    scenario_pack_version: int
    tutorial_starts: int = 0
    completed_tutorials: int = 0
    submitted_checks: int = 0
    correct_checks: int = 0
    reflections: int = 0
    completion_rate: float = 0.0
    learning_check_completion_rate: float = 0.0
    comprehension_rate: float = 0.0
    reflection_rate: float = 0.0


class Citation(BaseModel):
    """Stable provenance key and its confidence for an agent-visible fact."""

    key: str = Field(..., min_length=1, max_length=160)
    confidence: ConfidenceLabel = "medium"
    title: str | None = None
    url: str | None = None


class SourcedEntity(BaseModel):
    id: str = Field(..., min_length=1, max_length=160)
    entity_type: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=256)
    attributes: dict = Field(default_factory=dict)
    citations: list[Citation] = Field(..., min_length=1)


class SourcedEdge(BaseModel):
    source_id: str = Field(..., min_length=1, max_length=160)
    target_id: str = Field(..., min_length=1, max_length=160)
    relation_type: str = Field(..., min_length=1, max_length=64)
    attributes: dict = Field(default_factory=dict)
    citations: list[Citation] = Field(..., min_length=1)


class CausalRuleDefinition(BaseModel):
    id: str = Field(..., min_length=1, max_length=160)
    rule_type: str = Field(..., min_length=1, max_length=64)
    definition: dict = Field(default_factory=dict)
    citations: list[Citation] = Field(..., min_length=1)


class TriggerCard(BaseModel):
    id: str = Field(..., min_length=1, max_length=160)
    title: str = Field(..., min_length=1, max_length=256)
    summary: str = Field(..., min_length=1)
    citations: list[Citation] = Field(..., min_length=1)


class LadderState(BaseModel):
    rung: int = Field(..., ge=1, le=16)
    label: str = Field(..., min_length=1, max_length=256)
    description: str = Field(..., min_length=1)
    allowed_domains: list[DomainType | str] = Field(default_factory=list)
    off_ramps: list[str] = Field(default_factory=list)
    citations: list[Citation] = Field(..., min_length=1)


class CourseOfAction(BaseModel):
    summary: str
    domain: DomainType | str
    risk: RiskLevel | str = "medium"


class RedCommanderPlan(BaseModel):
    actor: str
    mlcoa: CourseOfAction
    mdcoa: CourseOfAction
    rationale: str


class AdjudicationReveal(BaseModel):
    force_modifier: float = Field(ge=-1, le=1)
    terrain_modifier: float = Field(ge=-1, le=1)
    logistics_modifier: float = Field(ge=-1, le=1)
    doctrine_modifier: float = Field(ge=-1, le=1)
    roll: float = Field(ge=-1, le=1)
    success_probability: float = Field(ge=0, le=1)
    rationale: list[str] = Field(default_factory=list)


class AnalystNote(BaseModel):
    summary: str
    citations: list[Citation] = Field(default_factory=list)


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


class LLMDegradationInfo(BaseModel):
    """User-visible LLM routing status when provider failover occurred."""

    degraded: bool = False
    active_provider: str | None = None
    configured_provider: str | None = None
    message: str | None = None


class Scene(BaseModel):
    """Canonical turn/scene contract emitted by the game master (§4)."""

    turn: int = Field(..., ge=1)
    sim_time: str
    situation: str
    map: MapState
    active_domains: list[DomainType | str] = Field(..., min_length=1, max_length=4)
    escalation_level: int = Field(..., ge=1, le=16)
    forces_status: dict[str, ForceStatus]
    choices: list[Choice] = Field(default_factory=list, max_length=4)
    allow_freetext: bool = True
    outcome: Optional[OutcomeType] = None
    score_delta: int = 0
    visuals: SceneVisuals
    video_prompt: str
    llm_degradation: LLMDegradationInfo | None = None
    # Scene v2 is strictly additive: v1 scenes continue to parse unchanged.
    scenario_pack: ScenarioPackRef | None = None
    trigger: TriggerCard | None = None
    ladder_state: LadderState | None = None
    red_commander_plan: RedCommanderPlan | None = None
    adjudication: AdjudicationReveal | None = None
    analyst_note: AnalystNote | None = None


# Alias used in plan/docs
Turn = Scene


class HiddenObjective(BaseModel):
    """Optional preset victory condition revealed mid-game."""

    id: str
    label: str
    reveal_at_turn: int = 3


class GameStateSnapshot(BaseModel):
    """Persisted adjudication state between turns."""

    scenario_config: dict
    world_state: dict
    player_side: str
    cumulative_score: int = 0
    scenario_title: str = ""
    escalation_history: list[int] = Field(default_factory=list)
    nuclear_release_authorized: bool = False
    decisive_factors: list[str] = Field(default_factory=list)
    random_event: Optional[str] = None
    hidden_objective: Optional[HiddenObjective] = None
    hidden_objective_met: Optional[bool] = None


class WargamePresetSummary(BaseModel):
    id: str
    title: str
    subtitle: str
    briefing: str
    prompt: str
    sides: list[str]
    default_side: str
    tags: list[str] = Field(default_factory=list)
    region: dict[str, float] = Field(default_factory=dict)
    triggers: list[TriggerCard] = Field(default_factory=list)
    curation: dict | None = None


class WargamePresetsListResponse(BaseModel):
    presets: list[WargamePresetSummary]


class WargameStartRequest(BaseModel):
    scenario_id: Optional[UUID] = None
    preset_id: Optional[str] = Field(default=None, min_length=1, max_length=64)
    trigger_id: Optional[str] = Field(default=None, min_length=1, max_length=160)
    requested_capability: Optional[DomainType] = None
    prompt: Optional[str] = Field(default=None, min_length=1, max_length=10000)
    player_side: str = Field(..., min_length=2, max_length=3)
    tutorial: bool = False


class WargameDecideRequest(BaseModel):
    choice_id: Optional[str] = None
    freetext: Optional[str] = Field(default=None, max_length=2000)
    nuclear_release_confirmed: bool = False
    acting_turn: Optional[int] = Field(
        default=None,
        description=(
            "The turn number the player is acting on (1-based). "
            "Used for idempotency: if the next turn already exists the server returns it "
            "without calling the LLM again. Omit to act on the session's current latest turn."
        ),
    )


class GameSessionResponse(BaseModel):
    id: UUID
    user_id: UUID
    scenario_id: Optional[UUID]
    scenario_pack_slug: Optional[str] = None
    scenario_pack_version: Optional[int] = None
    player_side: str
    status: str
    is_tutorial: bool = False
    current_turn: int
    parent_session_id: Optional[UUID] = None
    branch_from_turn_id: Optional[UUID] = None
    share_token: Optional[str] = None
    title: Optional[str] = None
    outcome: Optional[OutcomeType] = None
    final_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WargameSessionSummary(BaseModel):
    id: UUID
    title: Optional[str] = None
    scenario_title: Optional[str] = None
    player_side: str
    status: str
    is_tutorial: bool = False
    current_turn: int
    parent_session_id: Optional[UUID] = None
    branch_from_turn_id: Optional[UUID] = None
    share_token: Optional[str] = None
    outcome: Optional[OutcomeType] = None
    final_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class WargameSessionsListResponse(BaseModel):
    sessions: list[WargameSessionSummary]


class WargameBranchRequest(BaseModel):
    turn_id: UUID


class WargameBranchResponse(BaseModel):
    session_id: UUID
    session: GameSessionResponse


class WargameShareResponse(BaseModel):
    share_url: str


class SharedWargameResponse(BaseModel):
    title: Optional[str] = None
    scenario_title: Optional[str] = None
    player_side: str
    status: str
    current_turn: int
    outcome: Optional[str] = None
    final_score: Optional[int] = None
    decisive_factors: Optional[list[str]] = None
    turns: list[GameTurnRecord]


class GameTurnRecord(BaseModel):
    id: UUID
    session_id: UUID
    turn_number: int
    parent_turn_id: Optional[UUID]
    scene: Scene
    player_decision: Optional[str]
    resolved_state: Optional[GameStateSnapshot] = None
    llm_model: Optional[str] = None
    prompt_hash: Optional[str] = None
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


class WargameRecapCostEstimate(BaseModel):
    clip_count: int
    turn_count: int
    estimated_usd: float
    estimated_seconds: int
    provider: str


class WargameRecapStatusResponse(BaseModel):
    session_id: UUID
    status: str
    clip_count: int = 0
    clips_ready: int = 0
    turn_count: int = 0
    estimated_usd: float = 0.0
    estimated_seconds: int = 0
    provider: str = "mock"
    error: Optional[str] = None
    requested_at: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    duration_target_seconds: Optional[int] = None


class WargameRecapRequestResponse(BaseModel):
    session_id: UUID
    recap: WargameRecapStatusResponse


class WargameHubTelemetrySummary(BaseModel):
    sessions_with_turns: int
    avg_llm_calls: float
