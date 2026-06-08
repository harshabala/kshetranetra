'use client';

import { useCallback, useState } from 'react';
import WargameHub from '@/components/wargame/WargameHub';
import WargameShell from '@/components/wargame/WargameShell';
import { useWargame } from '@/hooks/useWargame';

export default function PlayPage() {
  const wargame = useWargame();
  const { phase, start, reset, sessionId, currentScene, error } = wargame;
  const [localStarting, setLocalStarting] = useState(false);

  const inGame = !!sessionId && !!currentScene && phase !== 'idle';

  const handleStart = useCallback(
    async (prompt: string, playerSide: string) => {
      setLocalStarting(true);
      try {
        await start({ prompt, player_side: playerSide });
      } catch {
        // error handled in hook
      } finally {
        setLocalStarting(false);
      }
    },
    [start]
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