'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import SimulationDisclaimer from '@/components/legal/SimulationDisclaimer';
import { Button, Card, Eyebrow } from '@/components/ui';
import { getLLMSettings } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const DISMISS_KEY = 'kn-first-run-wizard-done';

interface WargameFirstRunWizardProps {
  onStartErrantMissile: () => void;
  starting: boolean;
}

function isEngineReady(settings: {
  engine_ready?: boolean;
  api_key_set?: boolean;
  provider?: string;
  reachable?: boolean;
}): boolean {
  const provider = settings.provider || '';
  if (provider === 'composer') return true;
  if (settings.engine_ready) return true;
  if (provider === 'ollama' && settings.reachable) return true;
  return Boolean(settings.api_key_set && settings.reachable);
}

export function isFirstRunWizardDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(DISMISS_KEY) === '1';
}

export function dismissFirstRunWizard(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DISMISS_KEY, '1');
}

export default function WargameFirstRunWizard({
  onStartErrantMissile,
  starting,
}: WargameFirstRunWizardProps) {
  const { devGuestMode, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [engineReady, setEngineReady] = useState(true);
  const [provider, setProvider] = useState('composer');

  useEffect(() => {
    if (devGuestMode || isFirstRunWizardDismissed()) return;
    setOpen(true);
    getLLMSettings()
      .then((settings) => {
        setProvider(settings.provider || 'composer');
        setEngineReady(isEngineReady(settings));
      })
      .catch(() => {
        setEngineReady(true);
        setProvider('composer');
      });
  }, [devGuestMode]);

  const dismiss = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
  }, []);

  if (!open || devGuestMode) return null;

  const steps = [
    {
      title: 'Content notice',
      body: 'This wargame simulates fictional nuclear crises for entertainment. Read the notice below before continuing.',
      action: (
        <Button variant="primary" type="button" onClick={() => setStep(1)}>
          I understand — continue
        </Button>
      ),
      done: false,
    },
    {
      title: 'Create your command account',
      body: 'Sign in to save wars, replay turns, and share after-action reports.',
      action: isAuthenticated ? (
        <p className="font-mono text-[11px] text-accent-breeze">✓ Signed in</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" href="/register?next=/play">
            Register
          </Button>
          <Button variant="outline-sm" href="/login?next=/play">
            Sign in
          </Button>
        </div>
      ),
      done: isAuthenticated,
    },
    {
      title: 'Pick your simulation engine',
      body:
        provider === 'composer'
          ? 'Composer is ready — play instantly with no API key.'
          : 'Use Composer for zero-config play, or bring your own API key in Settings.',
      action: engineReady ? (
        <p className="font-mono text-[11px] text-accent-breeze">
          ✓ Engine ready ({provider})
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline-sm" href="/settings/llm">
            Configure engine
          </Button>
          <Button variant="outline-sm" href="/settings/llm?provider=composer">
            Use Composer
          </Button>
        </div>
      ),
      done: engineReady,
    },
    {
      title: 'Start Errant Missile',
      body: 'The canonical 2022 BrahMos misfire crisis — tutorial-friendly, nuclear thresholds included.',
      action: (
        <Button
          variant="primary"
          type="button"
          disabled={!isAuthenticated || !engineReady || starting}
          onClick={() => {
            dismiss();
            onStartErrantMissile();
          }}
        >
          {starting ? 'Opening theater…' : 'Start Errant Missile'}
        </Button>
      ),
      done: false,
    },
  ];

  const current = steps[step];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-canvas/90 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-run-wizard-title"
    >
      <Card padding="xl" className="w-full max-w-lg border-accent-sunset/30">
        <Eyebrow className="text-accent-sunset">First command briefing</Eyebrow>
        <h2 id="first-run-wizard-title" className="mt-2 font-sans text-display-xs text-ink">
          Welcome, commander
        </h2>
        <p className="mt-2 text-body-sm text-body-mid">
          Four steps to your first turn — no docs required.
        </p>

        <SimulationDisclaimer className="mt-4" />

        <ol className="mt-6 space-y-2 font-mono text-[11px] text-body-mid">
          {steps.map((s, i) => (
            <li key={s.title} className={i === step ? 'text-accent-sunset' : s.done ? 'text-accent-breeze' : ''}>
              {i + 1}. {s.title} {s.done ? '✓' : ''}
            </li>
          ))}
        </ol>

        <div className="mt-6 border-t border-hairline pt-6">
          <h3 className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-ink">
            {current.title}
          </h3>
          <p className="mt-2 text-body-sm text-body-mid">{current.body}</p>
          <div className="mt-4">{current.action}</div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {step > 0 ? (
              <Button variant="outline-sm" type="button" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            ) : null}
            {step < steps.length - 1 ? (
              <Button
                variant="outline-sm"
                type="button"
                disabled={!current.done}
                onClick={() => setStep((s) => s + 1)}
              >
                Next
              </Button>
            ) : null}
          </div>
          {step > 0 ? (
            <button
              type="button"
              onClick={dismiss}
              className="font-mono text-[11px] text-body-mid underline hover:text-ink"
            >
              Skip wizard
            </button>
          ) : null}
        </div>
        <p className="mt-4 font-mono text-[11px] text-body-mid">
          Need the legacy analyst sim?{' '}
          <Link href="/war-room" className="text-accent-sunset underline">
            Advanced simulation
          </Link>
        </p>
      </Card>
    </div>
  );
}