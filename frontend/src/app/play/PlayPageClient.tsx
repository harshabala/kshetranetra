'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoadingFallback from '@/components/LoadingFallback';
import WargameHub from '@/components/wargame/WargameHub';
import WargameShell from '@/components/wargame/WargameShell';
import WargameFirstRunWizard from '@/components/wargame/WargameFirstRunWizard';
import { useAuth } from '@/hooks/useAuth';
import { useWargame } from '@/hooks/useWargame';
import { AuthManager } from '@/lib/auth';
import { opsLog } from '@/lib/ops-log';

function PlayPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeSessionId = searchParams.get('session');
  const tutorialFromUrl = searchParams.get('tutorial') === '1';
  const { continueAsGuest, devGuestMode, isAuthenticated } = useAuth();
  const wargame = useWargame();
  const { phase, start, reset, loadSession, sessionId, currentScene, briefingScene, error, clearError } =
    wargame;
  const lastStartRef = useRef<{
    prompt?: string;
    presetId?: string;
    triggerId?: string;
    playerSide: string;
    tutorial?: boolean;
  } | null>(null);
  const [localStarting, setLocalStarting] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [resumeAttempted, setResumeAttempted] = useState(false);
  const [tutorialMode, setTutorialMode] = useState(tutorialFromUrl);

  useEffect(() => {
    let cancelled = false;
    async function ensureAuth() {
      if (AuthManager.getToken()) {
        if (!cancelled) setAuthReady(true);
        return;
      }
      if (devGuestMode) {
        await continueAsGuest();
      }
      if (!cancelled) setAuthReady(true);
    }
    void ensureAuth();
    return () => {
      cancelled = true;
    };
  }, [continueAsGuest, devGuestMode, isAuthenticated]);

  useEffect(() => {
    if (!authReady || !resumeSessionId || resumeAttempted || sessionId) return;
    let cancelled = false;
    async function resume() {
      if (!resumeSessionId) return;
      setResumeAttempted(true);
      try {
        if (!AuthManager.getToken()) {
          if (devGuestMode) {
            await continueAsGuest();
          }
        }
        await loadSession(resumeSessionId);
      } catch {
        // surfaced via hook error
      }
      if (!cancelled) setResumeAttempted(true);
    }
    void resume();
    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    continueAsGuest,
    devGuestMode,
    loadSession,
    resumeAttempted,
    resumeSessionId,
    sessionId,
  ]);

  const inGame =
    !!sessionId &&
    (!!currentScene || !!briefingScene) &&
    phase !== 'idle';

  const handleStart = useCallback(
    async (options: {
      prompt?: string;
      presetId?: string;
      triggerId?: string;
      playerSide: string;
      tutorial?: boolean;
    }) => {
      if (options.tutorial) {
        setTutorialMode(true);
        router.replace('/play?tutorial=1');
      }
      lastStartRef.current = options;
      setLocalStarting(true);
      try {
        if (!AuthManager.getToken()) {
          if (devGuestMode) {
            const ok = await continueAsGuest();
            if (!ok) throw new Error('Could not start guest session. Try signing in.');
          } else {
            throw new Error('Sign in required to start a war game.');
          }
        }
        opsLog.record({
          category: 'wargame',
          level: 'info',
          action: 'PLAY_START_CLICK',
          message: `Start war clicked for ${options.playerSide}`,
          detail: {
            player_side: options.playerSide,
            preset_id: options.presetId ?? null,
            trigger_id: options.triggerId ?? null,
            prompt_preview: options.prompt?.slice(0, 120) ?? null,
          },
        });
        await start({
          preset_id: options.presetId,
          trigger_id: options.triggerId,
          prompt: options.presetId ? undefined : options.prompt,
          player_side: options.playerSide,
          tutorial: options.tutorial,
        });

      } catch {
        // error handled in hook
      } finally {
        setLocalStarting(false);
      }
    },
    [continueAsGuest, devGuestMode, start, router]
  );

  const handleExit = useCallback(() => {
    reset();
    setTutorialMode(false);
  }, [reset]);

  const handleRetryStart = useCallback(() => {
    clearError();
    const last = lastStartRef.current;
    if (!last) return;
    void handleStart(last);
  }, [clearError, handleStart]);

  const handleStartErrantMissile = useCallback(() => {
    void handleStart({
      presetId: 'errant-missile',
      playerSide: 'IND',
      tutorial: true,
    });
  }, [handleStart]);

  if (inGame) {
    return (
      <WargameShell
        wargame={wargame}
        onExit={handleExit}
        tutorialMode={tutorialMode || tutorialFromUrl}
      />
    );
  }

  return (
    <>
      <WargameFirstRunWizard
        onStartErrantMissile={handleStartErrantMissile}
        starting={localStarting || phase === 'starting'}
      />
      <WargameHub
        onStart={handleStart}
        onRetryError={handleRetryStart}
        starting={localStarting || phase === 'starting'}
        error={error}
      />
    </>
  );
}

export default function PlayPageClient() {
  return (
    <Suspense fallback={<LoadingFallback label="PLAY" />}>
      <PlayPageContent />
    </Suspense>
  );
}
