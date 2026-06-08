import {
  CODEX_ALIASES,
  CODEX_ENTRIES,
  DOMAIN_CODEX_PATHS,
  codexHref,
  searchCodexEntries,
} from '@/lib/codex-catalog';

describe('codex-catalog', () => {
  it('indexes encyclopedia pages', () => {
    expect(CODEX_ENTRIES.length).toBeGreaterThan(90);
    expect(CODEX_ENTRIES.some((e) => e.path === '/nuclear')).toBe(true);
  });

  it('builds codex hrefs', () => {
    expect(codexHref('/cyber')).toBe('/codex/cyber');
    expect(codexHref('/codex/nuclear')).toBe('/codex/nuclear');
  });

  it('searches by title and tags', () => {
    const results = searchCodexEntries('brahmos');
    expect(results.length).toBe(0);
    const nuclear = searchCodexEntries('nuclear');
    expect(nuclear.some((e) => e.path === '/nuclear')).toBe(true);
  });

  it('maps wargame domains to codex paths', () => {
    expect(DOMAIN_CODEX_PATHS.nuclear).toBe('/codex/nuclear');
    expect(DOMAIN_CODEX_PATHS.cyber).toBe('/codex/cyber');
  });

  it('merges duplicate cyber routes', () => {
    expect(CODEX_ALIASES['/cyber-ops']).toBe('/cyber');
    expect(CODEX_ALIASES['/cyber-warfare']).toBe('/cyber');
  });

  it('aliases duplicate force and diplomacy routes to canonical pages', () => {
    expect(CODEX_ALIASES['/drones']).toBe('/uavs');
    expect(CODEX_ALIASES['/electronic-warfare']).toBe('/ew');
    expect(CODEX_ALIASES['/dew']).toBe('/directed-energy');
    expect(CODEX_ALIASES['/space']).toBe('/space-domain');
    expect(CODEX_ALIASES['/nuclear-forces']).toBe('/nuclear');
    expect(CODEX_ALIASES['/proliferation']).toBe('/wmd-tracker');
    expect(CODEX_ALIASES['/intel']).toBe('/intel-agencies');
    expect(CODEX_ALIASES['/alliance-network']).toBe('/alliances');
    expect(CODEX_ENTRIES.some((e) => e.path === '/drones')).toBe(false);
    expect(CODEX_ENTRIES.some((e) => e.path === '/uavs')).toBe(true);
  });
});