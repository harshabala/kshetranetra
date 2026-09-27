import { AuthManager, getWebSocketUrl } from '@/lib/auth';
import type { Scene, WargameDecideRequest } from '@/lib/wargame';

export type WargameResolvePhase = 'adjudicating' | 'validating' | 'preparing';

export const DECIDE_PROGRESS_LABELS: Record<WargameResolvePhase, string> = {
  adjudicating: 'Adjudicating theater reactions',
  validating: 'Validating game master response',
  preparing: 'Preparing next decision set',
};

export interface DecideStreamOptions {
  onProgress?: (phase: WargameResolvePhase, label: string) => void;
}

export interface DecideViaWsOptions {
  onProgress?: (phase: WargameResolvePhase) => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * The server received the order and answered with a definitive failure
 * (validation, quota, LLM error, queue outage). Callers must surface it
 * instead of replaying the same order over another transport: a blind replay
 * multiplies LLM spend and, without an idempotency key, can advance the war
 * twice.
 */
export class DecideServerError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'DecideServerError';
    this.status = status;
  }
}

/** HTTP statuses meaning "this transport is not available here", not "the order failed". */
const TRANSPORT_UNAVAILABLE_STATUSES = new Set([404, 405, 501]);

function parseSseChunk(
  buffer: string,
  onEvent: (event: string, data: Record<string, unknown>) => void,
): string {
  const parts = buffer.split('\n\n');
  const remainder = parts.pop() ?? '';
  for (const part of parts) {
    const lines = part.split('\n');
    let event = 'message';
    let dataLine = '';
    for (const line of lines) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLine += line.slice(5).trim();
      }
    }
    if (dataLine) {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(dataLine) as Record<string, unknown>;
      } catch {
        // ignore malformed frames
        continue;
      }
      // Outside the parse guard: handlers throw to report server errors, and
      // those must not be swallowed as "malformed frames".
      onEvent(event, data);
    }
  }
  return remainder;
}

export async function decideViaSse(
  sessionId: string,
  request: WargameDecideRequest,
  options?: DecideStreamOptions,
): Promise<Scene> {
  const token = AuthManager.getToken();
  if (!token) {
    throw new Error('Authentication required for decide stream');
  }

  const res = await fetch(`${API_BASE}/api/wargame/${sessionId}/decide/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(request),
    cache: 'no-store',
    credentials: 'include',
  });

  if (!res.ok || !res.body) {
    const detail = await res.text();
    const message = detail || `Decide stream failed (${res.status})`;
    if (!res.ok && !TRANSPORT_UNAVAILABLE_STATUSES.has(res.status)) {
      throw new DecideServerError(message, res.status);
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let scene: Scene | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = parseSseChunk(buffer, (event, data) => {
      if (event === 'phase' && typeof data.phase === 'string') {
        const phase = data.phase as WargameResolvePhase;
        const label =
          typeof data.label === 'string'
            ? data.label
            : DECIDE_PROGRESS_LABELS[phase] ?? phase;
        options?.onProgress?.(phase, label);
        return;
      }
      if (event === 'complete' && data.scene) {
        scene = data.scene as Scene;
        return;
      }
      if (event === 'error') {
        throw new DecideServerError(
          typeof data.detail === 'string' ? data.detail : 'Turn resolution failed',
          typeof data.status_code === 'number' ? data.status_code : null,
        );
      }
    });
  }

  if (!scene) {
    throw new Error('Decide stream ended without a scene');
  }
  return scene;
}

export function decideViaWs(
  sessionId: string,
  request: WargameDecideRequest,
  options?: DecideViaWsOptions,
): Promise<Scene> {
  return new Promise((resolve, reject) => {
    const token = AuthManager.getToken();
    if (!token) {
      reject(new Error('Authentication required for WebSocket'));
      return;
    }

    let settled = false;
    const finish = (handler: () => void) => {
      if (settled) return;
      settled = true;
      handler();
    };

    const ws = new WebSocket(getWebSocketUrl(`/ws/wargame/${sessionId}`, token));

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          action: 'decide',
          choice_id: request.choice_id ?? undefined,
          freetext: request.freetext ?? undefined,
          nuclear_release_confirmed: request.nuclear_release_confirmed ?? false,
          acting_turn: request.acting_turn ?? undefined,
        }),
      );
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data as string) as {
        type?: string;
        phase?: WargameResolvePhase;
        scene?: Scene;
        message?: string;
        recoverable?: boolean;
      };

      if (msg.type === 'resolving' && msg.phase) {
        options?.onProgress?.(msg.phase);
        return;
      }

      if (msg.type === 'turn_ready' && msg.scene) {
        finish(() => {
          ws.close();
          resolve(msg.scene as Scene);
        });
        return;
      }

      if (msg.type === 'error') {
        finish(() => {
          ws.close();
          reject(new DecideServerError(msg.message || 'Wargame WebSocket error'));
        });
      }
    };

    ws.onerror = () => {
      finish(() => {
        ws.close();
        reject(new Error('WebSocket connection failed'));
      });
    };

    ws.onclose = () => {
      finish(() => {
        reject(new Error('WebSocket closed before turn was ready'));
      });
    };
  });
}