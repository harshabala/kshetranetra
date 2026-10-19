import { TextDecoder, TextEncoder } from 'util';
import { DecideServerError, decideViaSse } from '@/hooks/useWargameStream';
import { AuthManager } from '@/lib/auth';

jest.mock('@/lib/auth', () => ({
  AuthManager: { hasSession: jest.fn() },
  getWebSocketTicketUrl: jest.fn(),
}));

Object.assign(globalThis, { TextDecoder, TextEncoder });

const mockHasSession = AuthManager.hasSession as jest.MockedFunction<typeof AuthManager.hasSession>;

function streamBody(text: string) {
  const bytes = new TextEncoder().encode(text);
  let sent = false;
  return {
    getReader: () => ({
      read: async () => {
        if (sent) return { done: true, value: undefined };
        sent = true;
        return { done: false, value: bytes };
      },
    }),
  };
}

function mockFetch(response: Record<string, unknown>) {
  const fetchMock = jest.fn().mockResolvedValue(response);
  Object.assign(globalThis, { fetch: fetchMock });
  return fetchMock;
}

describe('decideViaSse error classification', () => {
  beforeEach(() => {
    mockHasSession.mockReturnValue(true);
  });

  it('treats a server rejection as definitive so callers do not replay the order', async () => {
    mockFetch({ ok: false, status: 429, body: null, text: async () => 'Daily limit reached' });

    const promise = decideViaSse('session-1', { choice_id: 'c1', acting_turn: 1 });

    await expect(promise).rejects.toBeInstanceOf(DecideServerError);
    await expect(promise).rejects.toMatchObject({ status: 429 });
  });

  it('treats a missing stream endpoint as a transport failure that may fall back', async () => {
    mockFetch({ ok: false, status: 404, body: null, text: async () => 'Not Found' });

    const error = await decideViaSse('session-1', { choice_id: 'c1' }).catch((e) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(DecideServerError);
  });

  it('surfaces an SSE error event as a definitive server error', async () => {
    mockFetch({
      ok: true,
      status: 200,
      body: streamBody('event: error\ndata: {"detail":"LLM failed","status_code":502}\n\n'),
      text: async () => '',
    });

    const error = await decideViaSse('session-1', { choice_id: 'c1' }).catch((e) => e);

    expect(error).toBeInstanceOf(DecideServerError);
    expect(error.message).toBe('LLM failed');
    expect(error.status).toBe(502);
  });

  it('sends the acting turn as the idempotency key', async () => {
    const fetchMock = mockFetch({
      ok: true,
      status: 200,
      body: streamBody('event: complete\ndata: {"scene":{"turn":2}}\n\n'),
      text: async () => '',
    });

    const scene = await decideViaSse('session-1', { choice_id: 'c1', acting_turn: 1 });

    expect(scene).toEqual({ turn: 2 });
    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toMatchObject({ acting_turn: 1 });
  });
});

describe('decideViaSse transport', () => {
  beforeEach(() => {
    mockHasSession.mockReturnValue(true);
  });

  it('posts same-origin with the session cookie so a separate API host never drops auth', async () => {
    const fetchMock = mockFetch({ ok: false, status: 404, body: null, text: async () => 'Not Found' });
    await decideViaSse('session-1', { choice_id: 'c1' }).catch(() => undefined);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/wargame/session-1/decide/stream');
    expect(init.credentials).toBe('include');
    expect(JSON.stringify(init.headers)).not.toMatch(/authorization/i);
  });
});
