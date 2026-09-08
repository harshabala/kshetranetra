/**
 * Wargame Scene types — mirror backend/app/schemas/wargame.py (§4).
 * Keep in sync; see __tests__/wargame-contract.test.ts.
 */

export type IntensityLevel = 'low' | 'medium' | 'high' | 'critical';

export type DomainType =
  | 'land'
  | 'air'
  | 'naval'
  | 'cyber'
  | 'space'
  | 'nuclear'
  | 'diplomacy'
  | 'economic';

export type RiskLevel = 'low' | 'medium' | 'high';

export type OutcomeType = 'victory' | 'defeat' | 'stalemate' | 'catastrophe';

export type ImageSlot = 'hero' | 'inset' | 'thumbnail';

export type ImageType =
  | 'map_brief'
  | 'combat_moment'
  | 'satellite'
  | 'nuclear'
  | 'newsroom'
  | 'mission_loading';

export type ImageGenerationStatus =
  | 'pending'
  | 'ready'
  | 'failed'
  | 'skipped'
  | 'budget_exceeded'
  | 'art_unavailable';

export type ConfidenceLabel = 'high' | 'medium' | 'low' | 'unknown';

/** Immutable reference to a versioned curated scenario pack. */
export interface ScenarioPackRef {
  slug: string;
  version: number;
}

/** Stable provenance key and confidence for an agent-visible fact. */
export interface Citation {
  key: string;
  confidence: ConfidenceLabel;
  title?: string | null;
  url?: string | null;
}

export interface SourcedEntity {
  id: string;
  entity_type: string;
  name: string;
  attributes: Record<string, unknown>;
  citations: Citation[];
}

export interface SourcedEdge {
  source_id: string;
  target_id: string;
  relation_type: string;
  attributes: Record<string, unknown>;
  citations: Citation[];
}

export interface CausalRuleDefinition {
  id: string;
  rule_type: string;
  definition: Record<string, unknown>;
  citations: Citation[];
}

export interface TriggerCard {
  id: string;
  title: string;
  summary: string;
  citations: Citation[];
}

export interface LadderState {
  rung: number;
  label: string;
  description: string;
  allowed_domains?: (DomainType | string)[];
  /** Author-provided de-escalatory actions for this rung, when the pack supplies them. */
  off_ramps?: string[];
  citations: Citation[];
}

/** Red-cell assessment made available only for curated Scene v2 turns. */
export interface EnemyCommanderCourseOfAction {
  summary: string;
  domain: DomainType | string;
  risk: RiskLevel | string;
}

export interface EnemyCommanderAssessment {
  actor: string;
  mlcoa: EnemyCommanderCourseOfAction;
  mdcoa: EnemyCommanderCourseOfAction;
  rationale: string;
}

/** A sourced observation from the curated analyst cell. */
export interface AdvisorNote {
  summary: string;
  citations: Citation[];
}

/** Binding mechanics explanation supplied after White-cell adjudication. */
export interface AdjudicationExplanation {
  force_modifier: number;
  terrain_modifier: number;
  logistics_modifier: number;
  doctrine_modifier: number;
  roll: number;
  success_probability: number;
  rationale: string[];
}

export interface Choice {
  id: string;
  label: string;
  domain: DomainType | string;
  risk: RiskLevel | string;
  description: string;
}

export interface MapHighlight {
  region: string;
  coords: [number, number];
  intensity: IntensityLevel;
  label: string;
  why: string;
}

export interface MapState {
  focus_region: string;
  highlights: MapHighlight[];
}

export interface ForceStatus {
  readiness: number;
  losses: string[];
  notable: string;
}

export interface LoadingBrief {
  text: string;
  image_prompt_hint: string;
}

export interface ImageRequest {
  slot: ImageSlot;
  type: ImageType;
  prompt_hint: string;
}

export interface SceneVisuals {
  loading_brief: LoadingBrief;
  image_requests: ImageRequest[];
  image_status?: Record<string, ImageGenerationStatus | string>;
}

/** User-visible LLM routing status when provider failover occurred. */
export interface LLMDegradationInfo {
  degraded: boolean;
  active_provider?: string | null;
  configured_provider?: string | null;
  message?: string | null;
}

/** Canonical turn/scene contract emitted by the game master. */
export interface Scene {
  turn: number;
  sim_time: string;
  situation: string;
  map: MapState;
  active_domains: (DomainType | string)[];
  escalation_level: number;
  forces_status: Record<string, ForceStatus>;
  choices: Choice[];
  allow_freetext: boolean;
  outcome: OutcomeType | null;
  score_delta: number;
  visuals: SceneVisuals;
  video_prompt: string;
  llm_degradation?: LLMDegradationInfo | null;
  /** Optional v2 data; absence denotes a compatible legacy/preset scene. */
  scenario_pack?: ScenarioPackRef | null;
  trigger?: TriggerCard | null;
  ladder_state?: LadderState | null;
  red_commander_plan?: EnemyCommanderAssessment | null;
  analyst_note?: AdvisorNote | null;
  adjudication?: AdjudicationExplanation | null;
}

/** Alias used in plan/docs. */
export type Turn = Scene;

export interface HiddenObjective {
  id: string;
  label: string;
  reveal_at_turn: number;
}

export interface GameStateSnapshot {
  scenario_config: Record<string, unknown>;
  world_state: Record<string, unknown>;
  player_side: string;
  cumulative_score: number;
  scenario_title: string;
  escalation_history?: number[];
  nuclear_release_authorized?: boolean;
  decisive_factors?: string[];
  random_event?: string | null;
  hidden_objective?: HiddenObjective | null;
  hidden_objective_met?: boolean | null;
}

export interface WargamePresetSummary {
  id: string;
  title: string;
  subtitle: string;
  briefing: string;
  prompt: string;
  sides: string[];
  default_side: string;
  tags: string[];
  region: Record<string, number>;
  triggers: TriggerCard[];
  curation?: {
    pack_version: number;
    confidence: ConfidenceLabel;
    freshness: string;
  } | null;
}

export interface WargamePresetsListResponse {
  presets: WargamePresetSummary[];
}

export interface WargameStartRequest {
  scenario_id?: string;
  preset_id?: string;
  trigger_id?: string;
  prompt?: string;
  player_side: string;
  tutorial?: boolean;
}

export interface WargameDecideRequest {
  choice_id?: string;
  freetext?: string;
  nuclear_release_confirmed?: boolean;
  acting_turn?: number;
}

export interface GameSessionResponse {
  id: string;
  user_id: string;
  scenario_id: string | null;
  scenario_pack_slug?: string | null;
  scenario_pack_version?: number | null;
  player_side: string;
  status: string;
  is_tutorial?: boolean;
  current_turn: number;
  parent_session_id?: string | null;
  branch_from_turn_id?: string | null;
  share_token?: string | null;
  title?: string | null;
  outcome?: OutcomeType | null;
  final_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface LearningCheckAnswer {
  id: string;
  label: string;
}

export interface LearningCheckPrompt {
  available: boolean;
  question: string;
  answers: LearningCheckAnswer[];
  takeaway?: string | null;
  submitted: boolean;
  selected_answer_id?: string | null;
  correct?: boolean | null;
  feedback?: string | null;
  reflection?: string | null;
}

export interface LearningCheckSubmitRequest {
  answer_id: string;
  reflection?: string | null;
}

export interface LearningCheckResponse {
  submitted: boolean;
  selected_answer_id: string;
  correct: boolean;
  feedback: string;
  takeaway: string;
  reflection?: string | null;
}

export interface WargameLearningAggregate {
  scenario_pack_slug: string;
  scenario_pack_version: number;
  tutorial_starts: number;
  completed_tutorials: number;
  submitted_checks: number;
  correct_checks: number;
  reflections: number;
  completion_rate: number;
  learning_check_completion_rate: number;
  comprehension_rate: number;
  reflection_rate: number;
}

export interface WargameSessionSummary {
  id: string;
  title: string | null;
  scenario_title: string | null;
  player_side: string;
  status: string;
  is_tutorial?: boolean;
  current_turn: number;

  parent_session_id: string | null;
  branch_from_turn_id: string | null;
  share_token: string | null;
  outcome?: OutcomeType | null;
  final_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface WargameSessionsListResponse {
  sessions: WargameSessionSummary[];
}

export interface WargameBranchRequest {
  turn_id: string;
}

export interface WargameBranchResponse {
  session_id: string;
  session: GameSessionResponse;
}

export interface WargameShareResponse {
  share_url: string;
}

export interface SharedWargameResponse {
  title: string | null;
  scenario_title: string | null;
  player_side: string;
  status: string;
  current_turn: number;
  outcome: string | null;
  final_score: number | null;
  decisive_factors: string[] | null;
  turns: GameTurnRecord[];
}

export interface GameTurnRecord {
  id: string;
  session_id: string;
  turn_number: number;
  parent_turn_id: string | null;
  scene: Scene;
  player_decision: string | null;
  resolved_state: GameStateSnapshot | null;
  llm_model?: string | null;
  prompt_hash?: string | null;
  created_at: string;
}

export interface WargameStartResponse {
  session_id: string;
  session: GameSessionResponse;
  turn: Scene;
}

export interface WargameDetailResponse {
  session: GameSessionResponse;
  current_turn: Scene | null;
  resolved_state: GameStateSnapshot | null;
}

export interface WargameTurnsResponse {
  session_id: string;
  turns: GameTurnRecord[];
}

export interface WargameImageStatusResponse {
  session_id: string;
  turn: number;
  image_status: Record<string, string>;
}

export interface WargameRecapCostEstimate {
  clip_count: number;
  turn_count: number;
  estimated_usd: number;
  estimated_seconds: number;
  provider: string;
}

export interface WargameRecapStatusResponse {
  session_id: string;
  status: string;
  clip_count: number;
  clips_ready: number;
  turn_count: number;
  estimated_usd: number;
  estimated_seconds: number;
  provider: string;
  error?: string | null;
  requested_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  duration_target_seconds?: number | null;
}

export interface WargameRecapRequestResponse {
  session_id: string;
  recap: WargameRecapStatusResponse;
}

/** Key Scene fields required by the §4 contract (for contract tests). */
export const SCENE_CONTRACT_FIELDS = [
  'turn',
  'sim_time',
  'situation',
  'map',
  'active_domains',
  'escalation_level',
  'forces_status',
  'choices',
  'allow_freetext',
  'outcome',
  'score_delta',
  'visuals',
  'video_prompt',
  'llm_degradation',
  'scenario_pack',
  'trigger',
  'ladder_state',
  'red_commander_plan',
  'analyst_note',
  'adjudication',
] as const satisfies readonly (keyof Scene)[];
