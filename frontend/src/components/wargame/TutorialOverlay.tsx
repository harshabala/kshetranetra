'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Button } from '@/components/ui';
import {
  markWargameTutorialDone,
  WARGAME_TUTORIAL_STORAGE_KEY,
} from '@/lib/wargame-tutorial';

export type TutorialTarget =
  | 'situation'
  | 'map'
  | 'decisions'
  | 'escalation'
  | 'turn-log';

export interface TutorialStep {
  id: string;
  target: TutorialTarget | null;
  title: string;
  body: string;
  /** Minimum turn before this step can appear */
  minTurn: number;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'situation',
    target: 'situation',
    title: 'Read the situation',
    body: 'Start every turn here. The situation report summarizes intelligence, enemy posture, and what changed since last turn.',
    minTurn: 1,
  },
  {
    id: 'map',
    target: 'map',
    title: 'Check the map',
    body: 'Highlights show where action is concentrated. Pan and zoom to see units, strikes, and contested areas.',
    minTurn: 1,
  },
  {
    id: 'decisions',
    target: 'decisions',
    title: 'Issue your orders',
    body: 'Pick a course of action from the deck, or type a free-text order. Your choice drives how the theater reacts.',
    minTurn: 1,
  },
  {
    id: 'escalation',
    target: 'escalation',
    title: 'Watch escalation',
    body: 'The escalation meter (1–10) tracks how close the conflict is to full war. Riskier moves can push it higher.',
    minTurn: 1,
  },
  {
    id: 'turn-log',
    target: 'turn-log',
    title: 'Review the turn log',
    body: 'After orders resolve, open the turn log to see what happened — enemy reactions, adjudication, and outcomes.',
    minTurn: 2,
  },
  {
    id: 'complete',
    target: null,
    title: 'You know the loop',
    body: 'Each turn: read situation → check map → decide → watch escalation → review log. Tutorial ends after turn 3.',
    minTurn: 3,
  },
];

export const TUTORIAL_MAX_TURN = 3;

interface TutorialOverlayProps {
  active: boolean;
  turn: number;
  isResolving: boolean;
  onDismiss: () => void;
  onHighlightTab?: (tab: 'log') => void;
}

function getTargetRect(target: TutorialTarget | null): DOMRect | null {
  if (!target || typeof document === 'undefined') return null;
  const el = document.querySelector(`[data-tutorial="${target}"]`);
  if (!el) return null;
  return el.getBoundingClientRect();
}

export default function TutorialOverlay({
  active,
  turn,
  isResolving,
  onDismiss,
  onHighlightTab,
}: TutorialOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  const currentStep = TUTORIAL_STEPS[stepIndex];
  const isLastStep = stepIndex >= TUTORIAL_STEPS.length - 1;
  const stepReady = turn >= currentStep.minTurn;
  const showResolveHint =
    stepIndex === 3 && turn === 1 && !isResolving && stepReady;

  const handleFinish = useCallback(() => {
    if (dontShowAgain) {
      markWargameTutorialDone();
    }
    onDismiss();
  }, [dontShowAgain, onDismiss]);

  const handleSkip = useCallback(() => {
    if (dontShowAgain) {
      markWargameTutorialDone();
    }
    onDismiss();
  }, [dontShowAgain, onDismiss]);

  const handleNext = useCallback(() => {
    if (!stepReady) return;

    if (stepIndex === 3 && turn < 2) {
      return;
    }

    if (isLastStep) {
      markWargameTutorialDone();
      onDismiss();
      return;
    }

    setStepIndex((index) => Math.min(index + 1, TUTORIAL_STEPS.length - 1));
  }, [isLastStep, onDismiss, stepIndex, stepReady, turn]);

  useLayoutEffect(() => {
    if (!active || !stepReady) {
      setTargetRect(null);
      return;
    }

    const updateRect = () => {
      setTargetRect(getTargetRect(currentStep.target));
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);

    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [active, currentStep, stepReady]);

  useEffect(() => {
    if (!active) return;
    if (currentStep.target === 'turn-log') {
      onHighlightTab?.('log');
    }
  }, [active, currentStep.target, onHighlightTab]);

  useEffect(() => {
    if (!active || turn < 2) return;
    setStepIndex((index) => Math.max(index, 4));
  }, [active, turn]);

  useEffect(() => {
    if (!active || turn < TUTORIAL_MAX_TURN) return;
    setStepIndex((index) => Math.max(index, 5));
  }, [active, turn]);

  if (!active || turn > TUTORIAL_MAX_TURN) {
    return null;
  }

  if (isResolving) {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-canvas/60 p-4 backdrop-blur-[1px] sm:items-center"
        role="dialog"
        aria-label="Tutorial: turn resolution"
        data-testid="tutorial-overlay"
      >
        <div className="hud-panel max-w-md border border-accent-sunset/40 p-5 shadow-lg">
          <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-sunset">
            Tutorial · Turn {turn}
          </p>
          <h2 className="mt-2 font-sans text-body-lg text-ink">Orders resolving</h2>
          <p className="mt-2 text-body-sm hud-text-readable">
            The game master adjudicates your order, updates forces, and recalculates escalation.
            When the next turn loads, check the turn log.
          </p>
        </div>
      </div>
    );
  }

  const padding = 8;
  const highlightStyle = targetRect
    ? {
        top: targetRect.top - padding,
        left: targetRect.left - padding,
        width: targetRect.width + padding * 2,
        height: targetRect.height + padding * 2,
      }
    : null;

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-labelledby="tutorial-step-title"
      aria-describedby="tutorial-step-body"
      data-testid="tutorial-overlay"
    >
      <div className="absolute inset-0 bg-canvas/70 backdrop-blur-[1px]" aria-hidden />

      {highlightStyle ? (
        <div
          className="wargame-tutorial-highlight pointer-events-none absolute rounded-sm border-2 border-accent-breeze shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] motion-reduce:shadow-[0_0_0_2px_rgba(160,195,236,0.75)]"
          style={highlightStyle}
          data-testid="tutorial-highlight"
          aria-hidden
        />
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 sm:bottom-8">
        <div className="pointer-events-auto hud-panel w-full max-w-lg border border-accent-breeze/40 p-5 shadow-xl">
          <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-breeze">
            Tutorial · Step {stepIndex + 1} of {TUTORIAL_STEPS.length} · Turn {turn}
          </p>
          <h2 id="tutorial-step-title" className="mt-2 font-sans text-body-lg text-ink">
            {currentStep.title}
          </h2>
          <p id="tutorial-step-body" className="mt-2 text-body-sm hud-text-readable">
            {currentStep.body}
          </p>

          {showResolveHint ? (
            <p className="mt-3 rounded-sm border border-accent-sunset/30 bg-accent-sunset/5 px-3 py-2 font-mono text-[10px] text-accent-sunset">
              Issue an order to advance. The tutorial will resume on turn 2 with the turn log.
            </p>
          ) : null}

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-body-sm hud-text-readable">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-hairline"
            />
            Don&apos;t show again
          </label>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline-sm" type="button" onClick={handleSkip}>
              Skip tutorial
            </Button>
            <div className="flex gap-2">
              {stepIndex > 0 && stepReady ? (
                <Button
                  variant="outline-sm"
                  type="button"
                  onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
                >
                  Back
                </Button>
              ) : null}
              <Button
                variant="primary"
                type="button"
                onClick={isLastStep ? handleFinish : handleNext}
                disabled={!stepReady || showResolveHint}
                data-testid="tutorial-next"
              >
                {isLastStep ? 'Finish' : showResolveHint ? 'Pick an order' : 'Next'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { WARGAME_TUTORIAL_STORAGE_KEY };