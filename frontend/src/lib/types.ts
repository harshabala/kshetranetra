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

export interface EventDetail {
  event_type: string;
  description: string;
  location: { lat: number; lng: number } | null;
  actors: string[];
  outcome: Record<string, unknown> | null;
  significance: "low" | "medium" | "high" | "critical";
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
}
