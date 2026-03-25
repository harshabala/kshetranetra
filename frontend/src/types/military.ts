export interface Country {
  code: string;
  name: string;
  region: string;
  flag: string;
}

export interface MilitaryForces {
  country_code: string;
  active_personnel: number;
  reserve_personnel: number;
  defense_budget_usd_billions: number;
}

export interface Equipment {
  name: string;
  type: string;
  country: string;
  quantity: number;
  description?: string;
}

export interface Missile {
  name: string;
  country: string;
  type: 'ICBM' | 'IRBM' | 'MRBM' | 'SRBM' | 'SLBM' | 'cruise' | 'hypersonic';
  range_km: number;
  payload_kg: number;
  nuclear_capable: boolean;
  status: string;
  description: string;
}

export interface Submarine {
  name: string;
  hull_number: string;
  country: string;
  class: string;
  type: 'SSN' | 'SSBN' | 'SSK' | 'SSGN';
  displacement_tons: number;
  status: string;
}

export interface Flashpoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  severity: number;
  status: string;
  parties_involved: string[];
  background: string;
}

export interface Conflict {
  id: string;
  name: string;
  start_year: number;
  parties: Array<{ name: string; type: string; backers?: string[] }>;
  casualties_est: { military: number; civilian: number };
  intensity: 'low' | 'medium' | 'high';
  status: string;
}

export interface ArmsDeal {
  id: string;
  seller: string;
  buyer: string;
  items: string[];
  value_usd_millions: number;
  year: number;
  status: string;
  strategic_impact: string;
}

export interface Alliance {
  id: string;
  name: string;
  member_countries: string[];
  combined_budget_usd_billions: number;
  combined_personnel: number;
  mutual_defense_clause: boolean;
}

export interface UAV {
  name: string;
  country_of_origin: string;
  type: string;
  endurance_hours: number;
  payload_kg: number;
  combat_proven: boolean;
}

export interface Exercise {
  name: string;
  type: string;
  participants: string[];
  location: string;
  duration_days: number;
  significance: string;
}

export interface Treaty {
  name: string;
  year: number;
  signatories: number;
  type: string;
  status: string;
  key_provisions: string[];
}

export interface GeopoliticalEvent {
  id: string;
  date: string;
  title: string;
  category: string;
  region: string;
  countries_involved: string[];
  summary: string;
  severity: number;
}

export interface NuclearForce {
  country_code: string;
  estimated_warheads_total: number;
  deployed: number;
  delivery_systems: any;
  nuclear_doctrine: string;
  no_first_use_policy: boolean;
}

export interface RiskIndex {
  country: string;
  overall_risk: number;
  trend_6month: 'improving' | 'stable' | 'deteriorating';
  risk_factors: string[];
  forecast: string;
}
