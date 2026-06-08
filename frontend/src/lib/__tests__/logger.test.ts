import { log } from '../logger';

// Mock fetch globally
const mockFetch = jest.fn().mockResolvedValue({ ok: true });
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('log.error ships to /api/client-logs', () => {
  log.error('TestModule', 'something broke', { detail: 'x' });
  expect(mockFetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/client-logs$/),
    expect.objectContaining({
      method: 'POST',
      credentials: 'include',
    })
  );
});

test('log.info does NOT ship to /api/client-logs', () => {
  log.info('TestModule', 'all good');
  expect(mockFetch).not.toHaveBeenCalled();
});

test('log.warn ships to /api/client-logs via operations log', () => {
  log.warn('TestModule', 'heads up');
  expect(mockFetch).toHaveBeenCalledWith(
    '/api/client-logs',
    expect.objectContaining({ method: 'POST' })
  );
});

test('logger never throws even if fetch rejects', () => {
  mockFetch.mockRejectedValueOnce(new Error('network down'));
  expect(() => log.error('TestModule', 'crash')).not.toThrow();
});

test('log.error calls console.error', () => {
  log.error('TestModule', 'bad');
  expect(console.error).toHaveBeenCalled();
});