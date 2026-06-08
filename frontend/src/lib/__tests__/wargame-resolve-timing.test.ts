import {
  formatResolveEta,
  getResolveP50Ms,
  recordResolveDurationMs,
} from '@/lib/wargame-resolve-timing';

describe('wargame-resolve-timing', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('records samples and computes p50', () => {
    recordResolveDurationMs(4000);
    recordResolveDurationMs(8000);
    recordResolveDurationMs(12000);
    expect(getResolveP50Ms()).toBe(8000);
    expect(formatResolveEta(8000)).toBe('~8s typical');
  });

  it('formats minute-scale ETAs', () => {
    expect(formatResolveEta(125000)).toBe('~2m 5s typical');
  });
});