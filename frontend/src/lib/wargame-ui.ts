import type { RiskLevel } from '@/lib/wargame';

export const COUNTRY_NAMES: Record<string, string> = {
  IND: 'India',
  PAK: 'Pakistan',
  CHN: 'China',
  USA: 'United States',
  RUS: 'Russia',
  TWN: 'Taiwan',
  ISR: 'Israel',
  IRN: 'Iran',
  KOR: 'South Korea',
  PRK: 'North Korea',
  JPN: 'Japan',
  GBR: 'United Kingdom',
  FRA: 'France',
  DEU: 'Germany',
  AUS: 'Australia',
  PHL: 'Philippines',
  NOR: 'Norway',
  UKR: 'Ukraine',
};

export function countryLabel(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] || code.toUpperCase();
}

export const RISK_STYLES: Record<
  string,
  { bg: string; border: string; badge: string; text: string }
> = {
  low: {
    bg: 'bg-green-900/20',
    border: 'border-green-700',
    badge: 'bg-green-950 text-accent-breeze border-hairline',
    text: 'text-accent-breeze',
  },
  medium: {
    bg: 'bg-amber-900/20',
    border: 'border-amber-700',
    badge: 'bg-amber-950 text-accent-sunset-soft border-hairline',
    text: 'text-accent-sunset-soft',
  },
  high: {
    bg: 'bg-red-900/20',
    border: 'border-red-700',
    badge: 'bg-red-950 text-hostile border-hairline',
    text: 'text-hostile',
  },
};

export function riskStyle(risk: RiskLevel | string) {
  return RISK_STYLES[risk] || RISK_STYLES.medium;
}

export const ESCALATION_LEVEL_COLORS = [
  '#00FF88',
  '#AAFF00',
  '#FFFF00',
  '#FFCC00',
  '#FF8800',
  '#FF4400',
  '#FF0000',
  '#CC0000',
  '#8800FF',
  '#FFFFFF',
];

export const OUTCOME_STYLES: Record<
  string,
  { label: string; color: string; border: string }
> = {
  victory: { label: 'Victory', color: 'text-accent-breeze', border: 'border-accent-breeze/40' },
  defeat: { label: 'Defeat', color: 'text-hostile', border: 'border-hostile/40' },
  stalemate: { label: 'Stalemate', color: 'text-accent-sunset', border: 'border-accent-sunset/40' },
  catastrophe: { label: 'Catastrophe', color: 'text-purple-300', border: 'border-purple-500/40' },
};