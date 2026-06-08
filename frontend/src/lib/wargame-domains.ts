import type { DomainType } from '@/lib/wargame';

export const DOMAIN_LABELS: Record<string, string> = {
  land: 'Land forces',
  air: 'Air operations',
  naval: 'Naval theater',
  cyber: 'Cyber domain',
  space: 'Space / ISR',
  nuclear: 'Nuclear posture',
  diplomacy: 'Diplomacy',
  economic: 'Economic warfare',
};

export function domainLabel(domain: string): string {
  return DOMAIN_LABELS[domain.toLowerCase()] || domain;
}

export function isNuclearDomain(domain: string): boolean {
  return domain.toLowerCase() === 'nuclear';
}

export const NUCLEAR_UNLOCK_ESCALATION = 7;

export function nuclearChoicesUnlocked(escalationLevel: number): boolean {
  return escalationLevel >= NUCLEAR_UNLOCK_ESCALATION;
}

export function normalizeActiveDomains(domains: (DomainType | string)[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const domain of domains) {
    const key = String(domain).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  }
  return ordered;
}