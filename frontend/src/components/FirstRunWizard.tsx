'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Button, Card, Eyebrow, Input } from '@/components/ui';
import { getLLMSettings, updateLLMSettings } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const DISMISS_KEY = 'kn-first-run-wizard-dismissed';

export function isFirstRunWizardDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(DISMISS_KEY) === '1';
}

export function dismissFirstRunWizard(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DISMISS_KEY, '1');
}

export default function FirstRunWizard() {
  const router = useRouter();
  const pathname = usePathname();
  const { devGuestMode, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [apiKey, setApiKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (devGuestMode || !isAuthenticated || isFirstRunWizardDismissed()) {
      setChecking(false);
      return;
    }

    getLLMSettings()
      .then((settings) => {
        if (!settings.api_key_set) {
          setOpen(true);
        }
      })
      .catch(() => {
        // Fallback or ignore
      })
      .finally(() => {
        setChecking(false);
      });
  }, [devGuestMode, isAuthenticated]);

  const handleDismiss = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
    if (pathname !== '/play') {
      router.push('/play');
    }
  }, [router, pathname]);

  const handleSubmitKey = useCallback(async () => {
    if (!apiKey.trim()) {
      setError('Enter a valid API key');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await updateLLMSettings({
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-latest',
        api_key_primary: apiKey.trim(),
      });
      setStep(2); // Success step
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save API key';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [apiKey]);

  if (checking || !open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-canvas/90 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <Card padding="xl" className="w-full max-w-lg border-accent-breeze/30">
        <Eyebrow className="text-accent-breeze">Welcome to KshetraNetra</Eyebrow>
        
        {step === 0 && (
          <>
            <h2 className="mt-2 font-sans text-display-xs text-ink">
              Let's Get Started
            </h2>
            <p className="mt-2 text-body-sm text-body-mid">
              You need an LLM engine to simulate geopolitical conflicts. We're good, but we can't do the thinking for you.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline-sm" onClick={handleDismiss} type="button">
                Skip for now
              </Button>
              <Button variant="primary" onClick={() => setStep(1)} type="button">
                Continue
              </Button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="mt-2 font-sans text-display-xs text-ink">
              Configure Engine
            </h2>
            <p className="mt-2 text-body-sm text-body-mid">
              Drop your Anthropic API key here to power the simulation. We promise not to lose it.
            </p>
            <div className="mt-4">
              <Input
                type="password"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={isSubmitting}
              />
              {error && <p className="mt-2 text-sm text-accent-sunset">{error}</p>}
            </div>
            <div className="mt-6 flex justify-between gap-3">
              <Button variant="outline-sm" onClick={() => setStep(0)} disabled={isSubmitting} type="button">
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline-sm" onClick={handleDismiss} disabled={isSubmitting} type="button">
                  Skip
                </Button>
                <Button variant="primary" onClick={handleSubmitKey} disabled={isSubmitting || !apiKey.trim()} type="button">
                  {isSubmitting ? 'Saving...' : 'Save key'}
                </Button>
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="mt-2 font-sans text-display-xs text-ink">
              All Set
            </h2>
            <p className="mt-2 text-body-sm text-body-mid">
              Your engine is configured. Time to start the simulation before the world ends.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="primary" onClick={handleDismiss} type="button">
                Proceed to play
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
