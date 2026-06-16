import { tWargame } from '@/lib/i18n';

describe('wargame i18n stub', () => {
  it('returns English strings by key', () => {
    expect(tWargame('aar.copyLink')).toBe('Copy link');
    expect(tWargame('mission.brief')).toBe('Mission brief');
  });
});