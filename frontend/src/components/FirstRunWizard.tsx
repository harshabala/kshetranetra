'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Button, Card, Eyebrow } from '@/components/ui';
import { getLLMSettings } from '@/lib/api';
import { isEngineReady } from '@/lib/llm-engine';
import { useAuth } from '@/hooks/useAuth';

const DISMISS_KEY = 'kn-first-run-wizard-dismissed';
// Pages where a blocking modal would get in the way (or that it links to).
const QUIET_PATH_PREFIXES = ['/settings', '/login', '/register', '/legal', '/shared', '/onboarding'];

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
  const { devGuestMode, isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const isAdmin = user?.role === 'admin';
  const quietPath = QUIET_PATH_PREFIXES.some((prefix) => pathname?.startsWith(prefix));

  useEffect(() => {
    // Only admins can change provider settings, so only they are asked.
    if (devGuestMode || !isAuthenticated || !isAdmin || quietPath || isFirstRunWizardDismissed()) {
      setOpen(false);
      return;
    }

    let cancelled = false;
    getLLMSettings()
      .then((settings) => {
        if (!cancelled) setOpen(!isEngineReady(settings));
      })
      .catch(() => {
        // Settings unavailable: say nothing rather than nag.
      });
    return () => {
      cancelled = true;
    };
  }, [devGuestMode, isAuthenticated, isAdmin, quietPath]);

  const handleDismiss = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
    if (pathname !== '/play') {
      router.push('/play');
    }
  }, [router, pathname]);

  const handleConfigure = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
    router.push('/settings/simulation');
  }, [router]);

  if (!open) return null;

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
              Pick a provider and model and add its API key in Simulation Engine settings. Keys are stored encrypted on the server.
            </p>
            <div className="mt-6 flex justify-between gap-3">
              <Button variant="outline-sm" onClick={() => setStep(0)} type="button">
                Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline-sm" onClick={handleDismiss} type="button">
                  Skip
                </Button>
                <Button variant="primary" onClick={handleConfigure} type="button">
                  Open engine settings
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
