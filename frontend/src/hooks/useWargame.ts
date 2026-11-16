'use client';

import { useCallback, useRef, useState } from 'react';
import {
  decideWargame,
  getWargame,
  getWargameTurns,
  startWargame,
} from '@/lib/api';
import {
  DecideServerError,
  decideViaSse,
  decideViaWs,
  type WargameResolvePhase,
} from '@/hooks/useWargameStream';
import { AuthManager } from '@/lib/auth';
import { ApiError, classifyWargameError, formatApiError, isApiError } from '@/lib/api-errors';
import { recordResolveDurationMs } from '@/lib/wargame-resolve-timing';
import { opsLog } from '@/lib/ops-log';
import { playWargameCue } from '@/lib/wargame-sounds';
import { crossedEscalationThreshold } from '@/lib/wargame-ui';
import type {
  GameSessionResponse,
  GameStateSnapshot,
  GameTurnRecord,
  Scene,
  WargameDecideRequest,
  WargameStartRequest,
} from '@/lib/wargame';

export type WargamePhase =
  | 'idle'
  | 'starting'
  | 'resolving'
  | 'escalation_flash'
  | 'mission_briefing'
  | 'awaiting_decision'
  | 'turn_ready'
  | 'complete';

function phaseFromScene(scene: Scene | null): WargamePhase {
  if (!scene) return 'idle';
  if (scene.outcome) return 'complete';
  return 'awaiting_decision';
}

const MIN_RESOLVING_MS = 1400;

const WS_PROGRESS_MESSAGES: Record<WargameResolvePhase, string> = {
  adjudicating: 'Game master adjudicating theater reactions…',
  validating: 'Validating game master response…',
  preparing: 'Preparing next decision set…',
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function orderSummary(request: WargameDecideRequest): string {
  if (request.freetext?.trim()) {
    const text = request.freetext.trim();
    return text.length > 96 ? `${text.slice(0, 96)}…` : text;
  }
  if (request.choice_id) {
    return `Course of action ${request.choice_id}`;
  }
  return 'Orders issued';
}

function toStoredError(err: unknown): string | ApiError | null {
  if (isApiError(err)) return err;
  if (err instanceof Error) return classifyWargameError(err.message);
  if (typeof err === 'string') return classifyWargameError(err);
  return classifyWargameError('Unknown error');
}

function beginBriefingSequence(
  scene: Scene,
  priorEscalation: number,
  setters: {
    setBriefingScene: (s: Scene) => void;
    setPriorEscalation: (n: number) => void;
    setEscalationFlashLevel: (n: number | null) => void;
    setPhase: (p: WargamePhase) => void;
  }
): void {
  const crossed = crossedEscalationThreshold(priorEscalation, scene.escalation_level);
  setters.setBriefingScene(scene);
  setters.setPriorEscalation(priorEscalation);
  if (crossed) {
    setters.setEscalationFlashLevel(crossed);
    setters.setPhase('escalation_flash');
  } else {
    setters.setEscalationFlashLevel(null);
    setters.setPhase('mission_briefing');
    playWargameCue('resolve');
  }
}

export function useWargame() {
  const [phase, setPhase] = useState<WargamePhase>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [session, setSession] = useState<GameSessionResponse | null>(null);
  const [currentScene, setCurrentScene] = useState<Scene | null>(null);
  const [briefingScene, setBriefingScene] = useState<Scene | null>(null);
  const [priorEscalation, setPriorEscalation] = useState(1);
  const [escalationFlashLevel, setEscalationFlashLevel] = useState<number | null>(null);
  const [turnHistory, setTurnHistory] = useState<GameTurnRecord[]>([]);
  const [error, setError] = useState<string | ApiError | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [resolvePhaseLabel, setResolvePhaseLabel] = useState<string | null>(null);
  const [lastResolvedTurn, setLastResolvedTurn] = useState<number | null>(null);
  const [mapPulseKey, setMapPulseKey] = useState(0);
  const [resolvedState, setResolvedState] = useState<GameStateSnapshot | null>(null);
  // The order that failed to resolve, kept so the player can retry it as-is.
  const [failedOrder, setFailedOrder] = useState<WargameDecideRequest | null>(null);
  const failedOrderRef = useRef<WargameDecideRequest | null>(null);

  const reset = useCallback(() => {
    setPhase('idle');
    setSessionId(null);
    setSession(null);
    setCurrentScene(null);
    setBriefingScene(null);
    setPriorEscalation(1);
    setEscalationFlashLevel(null);
    setTurnHistory([]);
    setError(null);
    setStatusMessage(null);
    setResolvePhaseLabel(null);
    setLastResolvedTurn(null);
    setMapPulseKey(0);
    setResolvedState(null);
    failedOrderRef.current = null;
    setFailedOrder(null);
  }, []);

  const refreshTurns = useCallback(async (id: string) => {
    const response = await getWargameTurns(id);
    setTurnHistory(response.turns);
    const latest = response.turns.at(-1);
    if (latest?.resolved_state) {
      setResolvedState(latest.resolved_state);
    }
  }, []);

  const applyScene = useCallback((scene: Scene) => {
    setCurrentScene(scene);
    setBriefingScene(null);
    setEscalationFlashLevel(null);
    setMapPulseKey((k) => k + 1);
    setPhase(scene.outcome ? 'complete' : 'awaiting_decision');
  }, []);

  const completeMissionBriefing = useCallback(() => {
    if (!briefingScene) return;
    const scene = briefingScene;
    setSession((prev) =>
      prev
        ? { ...prev, current_turn: scene.turn, status: scene.outcome ? 'complete' : 'active' }
        : prev
    );
    setLastResolvedTurn(scene.turn);
    setStatusMessage(
      scene.outcome
        ? `War concluded — ${scene.outcome}`
        : `Turn ${scene.turn} — situation updated. Escalation ${scene.escalation_level}/10.`
    );
    applyScene(scene);
    playWargameCue('resolve');
  }, [applyScene, briefingScene]);

  const dismissEscalationFlash = useCallback(() => {
    setEscalationFlashLevel(null);
    setPhase('mission_briefing');
  }, []);

  const start = useCallback(
    async (request: WargameStartRequest) => {
      setPhase('starting');
      setError(null);
      setStatusMessage('Opening theater…');
      opsLog.record({
        category: 'wargame',
        level: 'info',
        action: 'WARGAME_START',
        message: 'Starting wargame session',
        detail: {
          player_side: request.player_side,
          has_prompt: Boolean(request.prompt),
          scenario_id: request.scenario_id ?? null,
        },
      });
      try {
        const response = await startWargame(request);
        setSessionId(response.session_id);
        setSession(response.session);
        setTurnHistory([]);
        setStatusMessage(null);
    setResolvePhaseLabel(null);
        opsLog.record({
          category: 'wargame',
          level: 'success',
          action: 'WARGAME_START_OK',
          message: `Wargame opened at turn ${response.turn.turn}`,
          detail: {
            session_id: response.session_id,
            turn: response.turn.turn,
            escalation: response.turn.escalation_level,
          },
        });

        if (response.turn.outcome) {
          setCurrentScene(response.turn);
          setPhase('complete');
          return response;
        }

        await refreshTurns(response.session_id);

        beginBriefingSequence(
          response.turn,
          Math.max(1, response.turn.escalation_level - 1),
          {
          setBriefingScene,
          setPriorEscalation,
          setEscalationFlashLevel,
          setPhase,
          }
        );
        return response;
      } catch (err) {
        const stored = toStoredError(err);
        setError(stored);
        setStatusMessage(null);
    setResolvePhaseLabel(null);
        setPhase('idle');
        opsLog.record({
          category: 'wargame',
          level: 'error',
          action: 'WARGAME_START_FAIL',
          message: formatApiError(stored) ?? 'Failed to start wargame',
        });
        throw err;
      }
    },
    [refreshTurns]
  );

  const decide = useCallback(
    async (request: WargameDecideRequest) => {
      if (!sessionId) {
        throw new Error('No active wargame session');
      }
      const started = Date.now();
      const priorEsc = currentScene?.escalation_level ?? priorEscalation;
      setPhase('resolving');
      setError(null);
      setResolvePhaseLabel(null);
      setStatusMessage(`Executing orders: ${orderSummary(request)}`);
      opsLog.record({
        category: 'wargame',
        level: 'info',
        action: 'WARGAME_DECIDE',
        message: `Submitting orders: ${orderSummary(request)}`,
        detail: {
          session_id: sessionId,
          choice_id: request.choice_id ?? null,
          has_freetext: Boolean(request.freetext?.trim()),
        },
      });
      try {
        if (!AuthManager.getToken()) {
          const authed = await AuthManager.ensureGuestBackendSession();
          if (!authed) {
            throw new Error('Sign in required to submit orders.');
          }
        }
        // Attach the turn number the player is currently acting on so the
        // backend can use it as an idempotency key (acting_turn).
        const actingTurnNumber = currentScene?.turn ?? undefined;
        const requestWithActingTurn: WargameDecideRequest = {
          ...request,
          acting_turn: actingTurnNumber,
        };
        let scene: Scene;
        const onStreamProgress = (phase: WargameResolvePhase, label: string) => {
          setResolvePhaseLabel(label);
          setStatusMessage(WS_PROGRESS_MESSAGES[phase] ?? label);
        };
        // Fall back to another transport only when the previous one could not
        // deliver the order. A definitive server answer (validation, quota,
        // LLM failure) is surfaced as-is rather than replayed.
        try {
          scene = await decideViaSse(sessionId, requestWithActingTurn, {
            onProgress: onStreamProgress,
          });
        } catch (sseError) {
          if (sseError instanceof DecideServerError) throw sseError;
          if (typeof WebSocket !== 'undefined') {
            try {
              scene = await decideViaWs(sessionId, requestWithActingTurn, {
                onProgress: (phase) => onStreamProgress(phase, WS_PROGRESS_MESSAGES[phase]),
              });
            } catch (wsError) {
              if (wsError instanceof DecideServerError) throw wsError;
              scene = await decideWargame(sessionId, requestWithActingTurn);
            }
          } else {
            scene = await decideWargame(sessionId, requestWithActingTurn);
          }
        }
        const elapsed = Date.now() - started;
        recordResolveDurationMs(elapsed);
        if (elapsed < MIN_RESOLVING_MS) {
          await delay(MIN_RESOLVING_MS - elapsed);
        }
        await refreshTurns(sessionId);
        setStatusMessage(null);
    setResolvePhaseLabel(null);
        failedOrderRef.current = null;
        setFailedOrder(null);

        if (scene.outcome) {
          setSession((prev) =>
            prev ? { ...prev, current_turn: scene.turn, status: 'complete' } : prev
          );
          setLastResolvedTurn(scene.turn);
          beginBriefingSequence(scene, priorEsc, {
            setBriefingScene,
            setPriorEscalation,
            setEscalationFlashLevel,
            setPhase,
          });
        } else {
          beginBriefingSequence(scene, priorEsc, {
            setBriefingScene,
            setPriorEscalation,
            setEscalationFlashLevel,
            setPhase,
          });
        }

        opsLog.record({
          category: 'wargame',
          level: 'success',
          action: 'WARGAME_DECIDE_OK',
          message: `Turn advanced to ${scene.turn} (escalation ${scene.escalation_level}/10)`,
          detail: {
            session_id: sessionId,
            turn: scene.turn,
            escalation: scene.escalation_level,
            outcome: scene.outcome,
          },
        });
        return scene;
      } catch (err) {
        // The reply may have been lost after the server saved the turn. Ask the
        // server before showing a failure; acting_turn also makes a resend safe.
        const actingTurn = currentScene?.turn ?? 0;
        try {
          const detail = await getWargame(sessionId);
          const saved = detail.current_turn;
          if (saved && saved.turn > actingTurn) {
            await refreshTurns(sessionId);
            setStatusMessage(null);
            setResolvePhaseLabel(null);
            failedOrderRef.current = null;
            setFailedOrder(null);
            setSession(detail.session);
            beginBriefingSequence(saved, priorEsc, {
              setBriefingScene,
              setPriorEscalation,
              setEscalationFlashLevel,
              setPhase,
            });
            return saved;
          }
        } catch {
          // Server unreachable: fall through to the retryable error state.
        }
        const stored = toStoredError(err);
        setError(stored);
        setStatusMessage(null);
        setResolvePhaseLabel(null);
        setPhase('awaiting_decision');
        failedOrderRef.current = request;
        setFailedOrder(request);
        opsLog.record({
          category: 'wargame',
          level: 'error',
          action: 'WARGAME_DECIDE_FAIL',
          message: formatApiError(stored) ?? 'Failed to resolve turn',
          detail: { session_id: sessionId },
        });
        throw err;
      }
    },
    [currentScene, priorEscalation, refreshTurns, sessionId]
  );

  const retryFailedOrder = useCallback(async () => {
    const order = failedOrderRef.current;
    if (!order) {
      setError(null);
      return undefined;
    }
    try {
      return await decide(order);
    } catch {
      // error surfaced via hook; failedOrder stays set for another retry
      return undefined;
    }
  }, [decide]);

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
      setResolvedState(detail.resolved_state);
      setPhase(phaseFromScene(detail.current_turn));
      await refreshTurns(id);
      return detail;
    } catch (err) {
      setError(toStoredError(err));
      throw err;
    }
  }, [refreshTurns]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    phase,
    sessionId,
    session,
    currentScene,
    briefingScene,
    priorEscalation,
    escalationFlashLevel,
    turnHistory,
    error,
    statusMessage,
    resolvePhaseLabel,
    lastResolvedTurn,
    mapPulseKey,
    resolvedState,
    failedOrder,
    retryFailedOrder,
    start,
    decide,
    acknowledgeTurn,
    completeMissionBriefing,
    dismissEscalationFlash,
    loadSession,
    refreshTurns,
    clearError,
    reset,
  };
}