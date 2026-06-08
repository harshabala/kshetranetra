'use client';

import { useCallback, useState } from 'react';
import {
  decideWargame,
  getWargame,
  getWargameTurns,
  startWargame,
} from '@/lib/api';
import { formatApiError, isApiError } from '@/lib/api-errors';
import type {
  GameSessionResponse,
  GameTurnRecord,
  Scene,
  WargameDecideRequest,
  WargameStartRequest,
} from '@/lib/wargame';

export type WargamePhase =
  | 'idle'
  | 'starting'
  | 'awaiting_decision'
  | 'resolving'
  | 'turn_ready'
  | 'complete';

function phaseFromScene(scene: Scene | null): WargamePhase {
  if (!scene) return 'idle';
  if (scene.outcome) return 'complete';
  return 'awaiting_decision';
}

function toErrorMessage(err: unknown): string | null {
  if (isApiError(err)) return formatApiError(err);
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Unknown error';
}

export function useWargame() {
  const [phase, setPhase] = useState<WargamePhase>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [session, setSession] = useState<GameSessionResponse | null>(null);
  const [currentScene, setCurrentScene] = useState<Scene | null>(null);
  const [turnHistory, setTurnHistory] = useState<GameTurnRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setPhase('idle');
    setSessionId(null);
    setSession(null);
    setCurrentScene(null);
    setTurnHistory([]);
    setError(null);
  }, []);

  const refreshTurns = useCallback(async (id: string) => {
    const response = await getWargameTurns(id);
    setTurnHistory(response.turns);
  }, []);

  const start = useCallback(
    async (request: WargameStartRequest) => {
      setPhase('starting');
      setError(null);
      try {
        const response = await startWargame(request);
        setSessionId(response.session_id);
        setSession(response.session);
        setCurrentScene(response.turn);
        setTurnHistory([]);
        setPhase(
          response.turn.outcome ? 'complete' : 'awaiting_decision'
        );
        return response;
      } catch (err) {
        setError(toErrorMessage(err));
        setPhase('idle');
        throw err;
      }
    },
    []
  );

  const decide = useCallback(
    async (request: WargameDecideRequest) => {
      if (!sessionId) {
        throw new Error('No active wargame session');
      }
      setPhase('resolving');
      setError(null);
      try {
        const scene = await decideWargame(sessionId, request);
        setCurrentScene(scene);
        setSession((prev) =>
          prev
            ? { ...prev, current_turn: scene.turn, status: scene.outcome ? 'complete' : 'active' }
            : prev
        );
        await refreshTurns(sessionId);
        setPhase(scene.outcome ? 'complete' : 'turn_ready');
        return scene;
      } catch (err) {
        setError(toErrorMessage(err));
        setPhase('awaiting_decision');
        throw err;
      }
    },
    [refreshTurns, sessionId]
  );

  const acknowledgeTurn = useCallback(() => {
    setPhase((current) =>
      current === 'turn_ready' ? 'awaiting_decision' : current
    );
  }, []);

  const loadSession = useCallback(async (id: string) => {
    setError(null);
    try {
      const detail = await getWargame(id);
      setSessionId(id);
      setSession(detail.session);
      setCurrentScene(detail.current_turn);
      setPhase(phaseFromScene(detail.current_turn));
      await refreshTurns(id);
      return detail;
    } catch (err) {
      setError(toErrorMessage(err));
      throw err;
    }
  }, [refreshTurns]);

  return {
    phase,
    sessionId,
    session,
    currentScene,
    turnHistory,
    error,
    start,
    decide,
    acknowledgeTurn,
    loadSession,
    refreshTurns,
    reset,
  };
}