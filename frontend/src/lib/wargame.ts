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
  | 'budget_exceeded';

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
}

/** Alias used in plan/docs. */
export type Turn = Scene;

export interface GameStateSnapshot {
  scenario_config: Record<string, unknown>;
  world_state: Record<string, unknown>;
  player_side: string;
  cumulative_score: number;
  scenario_title: string;
}

export interface WargameStartRequest {
  scenario_id?: string;
  prompt?: string;
  player_side: string;
}

export interface WargameDecideRequest {
  choice_id?: string;
  freetext?: string;
}

export interface GameSessionResponse {
  id: string;
  user_id: string;
  scenario_id: string | null;
  player_side: string;
  status: string;
  current_turn: number;
  created_at: string;
  updated_at: string;
}

export interface GameTurnRecord {
  id: string;
  session_id: string;
  turn_number: number;
  parent_turn_id: string | null;
  scene: Scene;
  player_decision: string | null;
  resolved_state: GameStateSnapshot | null;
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
] as const satisfies readonly (keyof Scene)[];