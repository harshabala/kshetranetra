export interface ScenarioConfig {
  valid: boolean;
  reason?: string;
  countries: { iso_code: string; role: string; name: string }[];
  trigger_event: string;
  conflict_type: string;
  geographic_scope: { primary_theaters: string[]; region: string };
  implied_alliances: { countries: string[]; type: string }[];
  time_horizon_days: number;
  time_resolution: "hour" | "day";
}

export interface SimulationRunProfile {
  tempo: "fast" | "balanced" | "deliberate";
  intensity: "low" | "balanced" | "high";
}

export interface WorldState {
  as_of: string;
  actors: Actor[];
  relationships: Relationship[];
  geography: Record<string, unknown>;
  recent_context: string;
}

export interface Actor {
  country: { iso_code: string; name: string; gdp_usd: number; defense_budget_usd: number; population: number };
  role: string;
  forces: Force[];
}

export interface Force {
  domain: string;
  category: string;
  equipment_name: string;
  count: number;
  quality_score: number;
}

export interface Relationship {
  country_a: string;
  country_b: string;
  rel_type: string;
  hostility_score: number;
}

export interface SimulationEvent {
  step_number: number;
  sim_time: string;
  events: EventDetail[];
  state_update: {
    force_changes: { country: string; category: string; delta: number }[];
    tension_level: number;
    narrative_summary: string;
  };
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface EventDetail {
  id?: string;
  event_type: string;
  action_type?: string;
  description: string;
  location: GeoPoint | null;
  actors: string[];
  outcome: Record<string, unknown> | null;
  significance: "low" | "medium" | "high" | "critical";
  severity?: number;
  metadata?: {
    from_location?: GeoPoint;
    to_location?: GeoPoint;
    [key: string]: unknown;
  };
  details?: {
    narrative?: string;
    actors?: string[];
    from_location?: GeoPoint;
    to_location?: GeoPoint;
    [key: string]: unknown;
  };
}

export interface ForceMovementUpdate {
  id: string;
  from: GeoPoint;
  to: GeoPoint;
  description?: string;
  createdAt: number;
}

export interface BranchComparisonResponse {
  runA: string;
  runB: string;
  divergence_step: number;
  events_a: ComparisonEvent[];
  events_b: ComparisonEvent[];
}

export interface ComparisonEvent {
  step_number: number;
  event_type: string;
  description: string;
  significance: string;
}

export interface MilitaryBase {
  id: string;
  name: string;
  country: string;
  base_type: string;
  lat: number;
  lng: number;
  branch: string;
  status: string;
  capacity?: number;
}

export interface WSMessage {
  type: "enrichment_step" | "enrichment_complete" | "briefing" | "simulation_event" | "simulation_complete" | "error";
  [key: string]: unknown;
}

export interface Scenario {
  id: string;
  prompt_text: string;
  status: string;
  time_resolution: string;
  world_state_snapshot: WorldState | null;
  created_at: string;
  user_id?: string | null;
  owner_email?: string | null;
}

export interface Run {
  id: string;
  scenario_id: string;
  run_number: number;
  total_steps: number | null;
  outcome_summary: Record<string, unknown> | null;
  llm_provider: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface ScenarioPlayback {
  run: Run;
  steps: SimulationEvent[];
}

export interface ChatReply {
  reply: string;
  triggered_fork: boolean;
  fork_run_id: string | null;
  fork_scenario_id: string | null;
  // legacy key from prior inline chat impl / older responses for safe fallback (no casts needed)
  forked_scenario_id?: string | null;
}

export interface ChatHistoryMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  triggered_fork: boolean;
  fork_run_id: string | null;
  created_at: string;
}

export interface RunReport {
  filename: string;
  content: string;
}

export interface ComparisonEvent {
  id?: string;
  step_number: number;
  event_type: string;
  description: string;
  location: { lat: number; lng: number } | null;
  data: Record<string, unknown> | null;
  sim_time: string;
  created_at?: string;
}

export interface RunSummary {
  id: string;
  scenario_id: string;
  created_at: string;
  total_steps: number | null;
}

export interface ComparisonDiffSummary {
  divergence_step: number | null;
  shared_event_count: number;
  divergent_a_count: number;
  divergent_b_count: number;
  summary: string;
}

export interface ForcePosition {
  id: string;
  unit_type: string;
  label: string;
  latitude: number;
  longitude: number;
  strength: number;
  status: "deployed" | "engaged" | "destroyed" | "moving";
  country_id: string;
}

export interface SupplyLine {
  id: string;
  from_lat: number;
  from_lng: number;
  to_lat: number;
  to_lng: number;
  label: string;
  route_type: string;
  status: "active" | "disrupted" | "destroyed";
}

export interface AirDefenseZone {
  id: string;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  system_name: string;
  status: "active" | "degraded" | "destroyed";
}

export interface ApiMapLayerData {
  step_number: number;
  force_positions: ForcePosition[];
  supply_lines: SupplyLine[];
  air_defense_zones: AirDefenseZone[];
}

export interface BranchComparisonResponse {
  run_a: RunSummary;
  run_b: RunSummary;
  shared_events: ComparisonEvent[];
  divergent_events_a: ComparisonEvent[];
  divergent_events_b: ComparisonEvent[];
  diff_summary: ComparisonDiffSummary;
}

export interface ShareResponse {
  share_url: string;
}

export interface SharedBriefingEvent {
  id: string;
  step_number: number;
  event_type: string;
  description: string;
  location: { lat: number; lng: number } | null;
  data: Record<string, unknown> | null;
  sim_time: string;
  created_at: string;
}

export interface MapAnnotation {
  id: string;
  run_id: string;
  latitude: number;
  longitude: number;
  title: string;
  content: string;
  annotation_type: string;
  color: string;
  icon: string;
  step_number: number | null;
  created_at: string;
}

export interface CreateAnnotation {
  lat: number;
  lng: number;
  title: string;
  content: string;
  type?: string;
  color?: string;
  icon?: string;
  step_number?: number | null;
}

export interface SharedBriefing {
  scenario_prompt: string;
  scenario_status: string;
  time_resolution: string;
  run_number: number;
  started_at: string;
  completed_at: string | null;
  outcome_summary: Record<string, unknown> | null;
  events: SharedBriefingEvent[];
}

export interface MapDrawing {
  id: string;
  run_id: string;
  drawing_type: "polygon" | "polyline" | "rectangle" | "circle";
  coordinates: number[][] | { center: number[]; radius: number };
  label: string | null;
  color: string;
  stroke_width: number;
  fill_opacity: number;
  step_number: number | null;
  created_at: string;
}

export interface CreateDrawing {
  drawing_type: "polygon" | "polyline" | "rectangle" | "circle";
  coordinates: number[][] | { center: number[]; radius: number };
  label?: string | null;
  color?: string;
  stroke_width?: number;
  fill_opacity?: number;
  step_number?: number | null;
}

export interface ChangeLogEntry {
  id: string;
  scenario_id: string;
  change_type: string;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

// ── Inventory / Arsenal ───────────────────────────────────────────

export interface CountryInventoryOverview {
  iso_code: string;
  name: string;
  region: string | null;
  flag: string;
  defense_budget_usd: number | null;
  total_equipment: number;
  total_personnel: number;
  category_counts: Record<string, number>;
}

export interface EquipmentSpecs {
  [key: string]: string | number | boolean | undefined;
}

export interface EquipmentItem {
  item_name: string;
  category: string;
  quantity: number;
  origin_country: string;
  year_inducted: number | null;
  status: string;
  specs: EquipmentSpecs;
  description: string;
  icon: string;
}

export interface CountryInventoryDetail {
  country: {
    name: string;
    iso_code: string;
    region: string | null;
    flag: string;
  };
  defense_budget_usd: number | null;
  total_personnel: number;
  personnel_by_branch: Record<string, number>;
  equipment_by_branch: {
    army: EquipmentItem[];
    navy: EquipmentItem[];
    air_force: EquipmentItem[];
  };
}

// ── Force Comparison / ORBAT ──────────────────────────────────────

export interface ForceComparisonCountry {
  iso: string;
  name: string;
  flag: string;
  personnel: number;
  personnel_by_branch: Record<string, number>;
  defense_budget: number;
  equipment_totals: Record<string, number>;
  by_category: Record<string, { name: string; count: number; category: string }[]>;
}

export interface ForceComparisonResponse {
  countries: ForceComparisonCountry[];
  advantages: Record<string, string[]>;
}

export interface ScenarioTemplate {
  id: string;
  name: string;
  description: string | null;
  prompt_text: string;
  time_resolution: string;
  tags: string[];
  is_builtin: boolean;
  use_count: number;
  created_at: string;
}

export interface OsintEvent {
  id: string;
  event_id_external: string | null;
  event_date: string;
  event_type: string;
  source_dataset: string;
  country: string | null;
  location_name: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  source_url: string | null;
  raw_data: Record<string, unknown> | null;
  fetched_at: string;
}
