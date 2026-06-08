import { opsLog } from '../ops-log';

const STORAGE_KEY = 'kshetranetra_ops_log';

const mockFetch = jest.fn().mockResolvedValue({ ok: true });
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockClear();
  localStorage.clear();
  opsLog.clear();
});

test('opsLog.record persists entries to localStorage', () => {
  opsLog.record({
    category: 'wargame',
    level: 'info',
    action: 'WARGAME_START',
    message: 'Starting wargame',
    detail: { player_side: 'IND' },
  });

  const raw = localStorage.getItem(STORAGE_KEY);
  expect(raw).toBeTruthy();
  const entries = JSON.parse(raw!);
  expect(entries).toHaveLength(1);
  expect(entries[0].action).toBe('WARGAME_START');
});

test('opsLog redacts sensitive detail fields', () => {
  opsLog.record({
    category: 'settings',
    level: 'info',
    action: 'SETTINGS_LLM_SAVE',
    message: 'Saving',
    detail: { api_key_primary: 'secret-key', provider: 'composer' },
  });

  const entry = opsLog.getEntries()[0];
  expect(entry.detail?.api_key_primary).toBe('[redacted]');
  expect(entry.detail?.provider).toBe('composer');
});

test('opsLog.exportText formats trace lines', () => {
  opsLog.record({
    category: 'api',
    level: 'error',
    action: 'API_POST',
    message: 'postApi /api/wargame/start failed',
  });

  const text = opsLog.exportText();
  expect(text).toContain('API_POST');
  expect(text).toContain('postApi /api/wargame/start failed');
});

test('opsLog.clear removes all entries', () => {
  opsLog.record({
    category: 'nav',
    level: 'info',
    action: 'ROUTE_CHANGE',
    message: 'Navigated to /play',
  });
  opsLog.clear();
  expect(opsLog.getEntries()).toHaveLength(0);
});

test('opsLog.subscribe notifies listeners', () => {
  const seen: number[] = [];
  const unsubscribe = opsLog.subscribe((entries) => {
    seen.push(entries.length);
  });

  opsLog.record({
    category: 'system',
    level: 'info',
    action: 'SESSION_START',
    message: 'Session initialized',
  });

  expect(seen.length).toBeGreaterThanOrEqual(2);
  unsubscribe();
});