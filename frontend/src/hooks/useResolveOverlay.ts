'use client';

import { useEffect, useState } from 'react';
import { formatResolveEta, getResolveP50Ms } from '@/lib/wargame-resolve-timing';

const RESOLVE_PHASES = [
  'Resolving your orders',
  'Enemy counter-move',
  'Escalation check',
  'Rendering theater',
] as const;

export function useResolveOverlay(isResolving: boolean, statusMessage: string | null) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [etaLabel, setEtaLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!isResolving) {
      setPhaseIndex(0);
      return;
    }
    setEtaLabel(formatResolveEta(getResolveP50Ms()));
    const timer = window.setInterval(() => {
      setPhaseIndex((i) => (i + 1) % RESOLVE_PHASES.length);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isResolving]);

  const phaseLabel = RESOLVE_PHASES[phaseIndex];
  const detail =
    statusMessage?.replace(/^Executing orders:\s*/i, '') ||
    'Game master adjudicating theater reactions…';

  return { phaseLabel, detail, etaLabel };
}