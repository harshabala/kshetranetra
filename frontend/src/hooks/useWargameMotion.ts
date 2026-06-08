'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type MotionPhase = 'idle' | 'enter' | 'visible' | 'exit';

const DEFAULT_EXIT_MS = 280;

/** Tracks pointer vs keyboard so high-frequency keyboard actions can skip decorative motion. */
export function useInputModality(): 'keyboard' | 'pointer' {
  const [modality, setModality] = useState<'keyboard' | 'pointer'>('pointer');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Tab' ||
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.key === 'Escape'
      ) {
        setModality('keyboard');
      }
    };
    const onPointer = () => setModality('pointer');

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, []);

  return modality;
}

/** Mount/unmount with enter + exit phases for overlay-style UI (CSS-driven). */
export function useMotionPresence(
  visible: boolean,
  exitDurationMs: number = DEFAULT_EXIT_MS
): { mounted: boolean; phase: MotionPhase } {
  const [mounted, setMounted] = useState(visible);
  const [phase, setPhase] = useState<MotionPhase>(visible ? 'enter' : 'idle');
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearExitTimer = useCallback(() => {
    if (exitTimer.current) {
      clearTimeout(exitTimer.current);
      exitTimer.current = null;
    }
  }, []);

  useEffect(() => {
    clearExitTimer();

    if (visible) {
      setMounted(true);
      setPhase('enter');
      const enterFrame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('visible'));
      });
      return () => cancelAnimationFrame(enterFrame);
    }

    if (mounted) {
      setPhase('exit');
      exitTimer.current = setTimeout(() => {
        setMounted(false);
        setPhase('idle');
        exitTimer.current = null;
      }, exitDurationMs);
    }

    return clearExitTimer;
  }, [visible, mounted, exitDurationMs, clearExitTimer]);

  return { mounted, phase };
}

/** Re-run enter animation when a key changes (e.g. turn advance), with optional exit first. */
export function usePulseReveal(
  pulseKey: number | string,
  exitDurationMs: number = 220
): { phase: MotionPhase; displayKey: number | string } {
  const [displayKey, setDisplayKey] = useState(pulseKey);
  const [phase, setPhase] = useState<MotionPhase>('enter');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didInitialEnter = useRef(false);

  useEffect(() => {
    if (!didInitialEnter.current) {
      didInitialEnter.current = true;
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('visible'));
      });
      return () => cancelAnimationFrame(frame);
    }

    if (pulseKey === displayKey) return;

    if (timer.current) clearTimeout(timer.current);
    setPhase('exit');

    timer.current = setTimeout(() => {
      setDisplayKey(pulseKey);
      setPhase('enter');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('visible'));
      });
      timer.current = null;
    }, exitDurationMs);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pulseKey, displayKey, exitDurationMs]);

  return { phase, displayKey };
}

/** Enter animation when tab / panel identity changes. */
export function useTabMotion(activeId: string): MotionPhase {
  const [phase, setPhase] = useState<MotionPhase>('visible');
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    setPhase('enter');
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setPhase('visible'));
    });
    return () => cancelAnimationFrame(frame);
  }, [activeId]);

  return phase;
}

export function motionDataAttr(
  phase: MotionPhase,
  instant?: boolean
): { 'data-motion': MotionPhase | 'instant' } {
  if (instant && (phase === 'enter' || phase === 'visible')) {
    return { 'data-motion': 'instant' };
  }
  return { 'data-motion': phase };
}