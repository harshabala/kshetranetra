'use client';

import { useCallback, useEffect, useState } from 'react';
import WargameHub from '@/components/wargame/WargameHub';
import WargameShell from '@/components/wargame/WargameShell';
import { useAuth } from '@/hooks/useAuth';
import { useWargame } from '@/hooks/useWargame';
import { AuthManager } from '@/lib/auth';

export default function PlayPage() {
  const { continueAsGuest, devGuestMode, isAuthenticated } = useAuth();
  const wargame = useWargame();
  const { phase, start, reset, sessionId, currentScene, error } = wargame;
  const [localStarting, setLocalStarting] = useState(false);
  const [authReady, setAuthReady] = useState(false);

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

  const inGame = !!sessionId && !!currentScene && phase !== 'idle';

  const handleStart = useCallback(
    async (prompt: string, playerSide: string) => {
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
        await start({ prompt, player_side: playerSide });
      } catch {
        // error handled in hook
      } finally {
        setLocalStarting(false);
      }
    },
    [continueAsGuest, devGuestMode, start]
  );

  const handleExit = useCallback(() => {
    reset();
  }, [reset]);

  if (inGame) {
    return <WargameShell wargame={wargame} onExit={handleExit} />;
  }

  return (
    <WargameHub
      onStart={handleStart}
      starting={localStarting || phase === 'starting'}
      error={error}
    />
  );
}