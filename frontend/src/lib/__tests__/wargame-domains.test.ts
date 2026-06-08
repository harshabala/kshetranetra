import {
  isNuclearDomain,
  normalizeActiveDomains,
  nuclearChoicesUnlocked,
} from '@/lib/wargame-domains';

describe('wargame-domains', () => {
  it('detects nuclear domain', () => {
    expect(isNuclearDomain('nuclear')).toBe(true);
    expect(isNuclearDomain('air')).toBe(false);
  });

  it('unlocks nuclear choices at escalation 7+', () => {
    expect(nuclearChoicesUnlocked(6)).toBe(false);
    expect(nuclearChoicesUnlocked(7)).toBe(true);
  });

  it('deduplicates active domains', () => {
    expect(normalizeActiveDomains(['land', 'air', 'land'])).toEqual(['land', 'air']);
  });
});