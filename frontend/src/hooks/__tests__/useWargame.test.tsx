import { renderHook, act } from '@testing-library/react';
import { useWargame } from '@/hooks/useWargame';
import * as api from '@/lib/api';
import * as stream from '@/hooks/useWargameStream';
import type { Scene } from '@/lib/wargame';

jest.mock('@/lib/api', () => ({
  decideWargame: jest.fn(),
  getWargame: jest.fn(),
  getWargameTurns: jest.fn(),
  startWargame: jest.fn(),
}));
jest.mock('@/hooks/useWargameStream', () => {
  class DecideServerError extends Error {
    status: number | null;
    constructor(message: string, status: number | null = null) {
      super(message);
      this.status = status;
    }
  }
  return { DecideServerError, decideViaSse: jest.fn(), decideViaWs: jest.fn() };
});
jest.mock('@/lib/auth', () => ({
  AuthManager: { getToken: () => 'token', ensureGuestBackendSession: jest.fn() },
}));
jest.mock('@/lib/wargame-sounds', () => ({ playWargameCue: jest.fn() }));
jest.mock('@/lib/ops-log', () => ({ opsLog: { record: jest.fn() } }));

const mocked = api as jest.Mocked<typeof api>;
const sse = stream.decideViaSse as jest.Mock;

function scene(turn: number, extra: Partial<Scene> = {}): Scene {
  return {
    turn,
    sim_time: `Day ${turn}`,
    situation: 's',
    map: { focus_region: 'Punjab border', highlights: [] },
    active_domains: ['land'],
    escalation_level: 4,
    forces_status: {},
    choices: [{ id: 'c1', label: 'Hold', domain: 'diplomacy', risk: 'low', description: 'd' }],
    allow_freetext: true,
    outcome: null,
    score_delta: 0,
    visuals: { loading_brief: { text: 't', image_prompt_hint: 'h' }, image_requests: [] },
    video_prompt: 'v',
    ...extra,
  } as Scene;
}

const SESSION = { id: 'sess-1', current_turn: 1, status: 'active' } as never;

async function startedHook() {
  mocked.startWargame.mockResolvedValue({ session_id: 'sess-1', session: SESSION, turn: scene(1) } as never);
  mocked.getWargameTurns.mockResolvedValue({ session_id: 'sess-1', turns: [] } as never);
  const hook = renderHook(() => useWargame());
  await act(async () => {
    await hook.result.current.start({ player_side: 'IND', preset_id: 'errant-missile' } as never);
  });
  act(() => hook.result.current.completeMissionBriefing());
  expect(hook.result.current.phase).toBe('awaiting_decision');
  return hook;
}

describe('useWargame resilience', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mocked.getWargameTurns.mockResolvedValue({ session_id: 'sess-1', turns: [] } as never);
    (stream.decideViaWs as jest.Mock).mockRejectedValue(new Error('no ws'));
  });
  afterEach(() => jest.useRealTimers());

  it('shows progress while resolving, then moves to the briefing', async () => {
    const { result } = await startedHook();
    let resolveScene!: (s: Scene) => void;
    sse.mockImplementation((_id: string, _req: unknown, opts: { onProgress: (p: string, l: string) => void }) => {
      opts.onProgress('adjudicating', 'Adjudicating');
      return new Promise<Scene>((r) => {
        resolveScene = r;
      });
    });
    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.decide({ choice_id: 'c1' });
    });
    expect(result.current.phase).toBe('resolving');
    expect(result.current.resolvePhaseLabel).toBe('Adjudicating');
    expect(result.current.statusMessage).toMatch(/adjudicating/i);
    await act(async () => {
      resolveScene(scene(2));
      await jest.advanceTimersByTimeAsync(2000);
      await pending;
    });
    expect(result.current.phase).toBe('mission_briefing');
    expect(result.current.error).toBeNull();
  });

  it('a failed turn returns to awaiting_decision with the order kept for retry', async () => {
    const { result } = await startedHook();
    sse.mockRejectedValue(new stream.DecideServerError('boom', 502));
    mocked.getWargame.mockResolvedValue({ session: SESSION, current_turn: scene(1), resolved_state: null } as never);
    await act(async () => {
      await result.current.decide({ choice_id: 'c1' }).catch(() => undefined);
    });
    expect(result.current.phase).toBe('awaiting_decision');
    expect(result.current.error).not.toBeNull();
    expect(result.current.statusMessage).toBeNull();
    expect(result.current.failedOrder).toEqual({ choice_id: 'c1' });
    expect(result.current.currentScene?.turn).toBe(1); // game not lost
  });

  it('retryFailedOrder resends the same order with the same acting_turn and recovers', async () => {
    const { result } = await startedHook();
    sse.mockRejectedValueOnce(new stream.DecideServerError('timeout', 502));
    mocked.getWargame.mockResolvedValue({ session: SESSION, current_turn: scene(1), resolved_state: null } as never);
    await act(async () => {
      await result.current.decide({ freetext: 'hold the line' }).catch(() => undefined);
    });
    sse.mockResolvedValueOnce(scene(2));
    await act(async () => {
      const p = result.current.retryFailedOrder();
      await jest.advanceTimersByTimeAsync(2000);
      await p;
    });
    const calls = sse.mock.calls.map((c) => c[1]);
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
    expect(calls[1]).toMatchObject({ freetext: 'hold the line', acting_turn: 1 });
    expect(result.current.error).toBeNull();
    expect(result.current.failedOrder).toBeNull();
    expect(result.current.phase).toBe('mission_briefing');
  });

  it('adopts the saved turn when the reply was lost after the server resolved it', async () => {
    const { result } = await startedHook();
    sse.mockRejectedValue(new Error('network dropped'));
    (stream.decideViaWs as jest.Mock).mockRejectedValue(new Error('no ws'));
    mocked.decideWargame.mockRejectedValue(new Error('network dropped'));
    mocked.getWargame.mockResolvedValue({
      session: { ...(SESSION as object), current_turn: 2 },
      current_turn: scene(2),
      resolved_state: null,
    } as never);
    await act(async () => {
      await result.current.decide({ choice_id: 'c1' });
    });
    expect(result.current.error).toBeNull();
    expect(result.current.failedOrder).toBeNull();
    expect(result.current.phase).toBe('mission_briefing');
    expect(result.current.briefingScene?.turn).toBe(2);
  });

  it('keeps the order retryable when the retry fails too', async () => {
    const { result } = await startedHook();
    sse.mockRejectedValue(new stream.DecideServerError('down', 502));
    mocked.getWargame.mockResolvedValue({ session: SESSION, current_turn: scene(1), resolved_state: null } as never);
    await act(async () => {
      await result.current.decide({ choice_id: 'c1' }).catch(() => undefined);
    });
    await act(async () => {
      await result.current.retryFailedOrder();
    });
    expect(result.current.failedOrder).toEqual({ choice_id: 'c1' });
    expect(result.current.phase).toBe('awaiting_decision');
  });
});
