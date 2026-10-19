/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';
import { CODEX_ALIASES, CODEX_ENTRIES } from '@/lib/codex-catalog';

const APP_DIR = path.join(__dirname, '..', '..', 'app');
const hasPage = (route: string) => fs.existsSync(path.join(APP_DIR, route, 'page.tsx'));

describe('codex routes on disk', () => {
  it('has a page for every catalog entry', () => {
    expect(CODEX_ENTRIES.filter((entry) => !hasPage(entry.path)).map((e) => e.path)).toEqual([]);
  });

  it('points every alias at a catalog entry', () => {
    const entryPaths = new Set(CODEX_ENTRIES.map((entry) => entry.path));
    const dangling = Object.entries(CODEX_ALIASES).filter(([, target]) => !entryPaths.has(target));
    expect(dangling).toEqual([]);
  });

  it('keeps no page behind an alias, so the redirect is the only route', () => {
    expect(Object.keys(CODEX_ALIASES).filter(hasPage)).toEqual([]);
  });
});
