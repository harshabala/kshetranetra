import { AuthManager, getWebSocketUrl } from '@/lib/auth';
import type { Scene, WargameDecideRequest } from '@/lib/wargame';

export type WargameResolvePhase = 'adjudicating' | 'validating';

export interface DecideViaWsOptions {
  onProgress?: (phase: WargameResolvePhase) => void;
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
          reject(new Error(msg.message || 'Wargame WebSocket error'));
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