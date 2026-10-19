'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Button, Card, Eyebrow } from '@/components/ui';
import { getLLMSettings } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const DISMISS_KEY = 'kn-first-run-wizard-dismissed';
const SETTINGS_PATH = '/settings/simulation';

// Pages where a blocking modal would get in the way: the engine settings
// themselves, auth forms, and /play (which runs its own first-run wizard).
const SUPPRESSED_PREFIXES = ['/settings', '/login', '/register', '/play'];

function isSuppressedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return SUPPRESSED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isFirstRunWizardDismissed(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(DISMISS_KEY) === '1';
}

export function dismissFirstRunWizard(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DISMISS_KEY, '1');
}

/**
 * One-time nudge for an admin whose deployment has no LLM key yet. Only
 * admins can change provider settings, so other users never see it.
 */
export default function FirstRunWizard() {
  const router = useRouter();
  const pathname = usePathname();
  const { devGuestMode, isAuthenticated, user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const suppressed = isSuppressedPath(pathname);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (devGuestMode || !isAuthenticated || !isAdmin || suppressed || isFirstRunWizardDismissed()) {
      setOpen(false);
      return;
    }

    let cancelled = false;
    getLLMSettings()
      .then((settings) => {
        if (!cancelled && !settings.api_key_set) setOpen(true);
      })
      .catch(() => {
        // Settings status is best-effort; never block the app on it.
      });
    return () => {
      cancelled = true;
    };
  }, [devGuestMode, isAuthenticated, isAdmin, suppressed]);

  const handleDismiss = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
  }, []);

  const handleConfigure = useCallback(() => {
    dismissFirstRunWizard();
    setOpen(false);
    router.push(SETTINGS_PATH);
  }, [router]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleDismiss]);

  if (!open || suppressed) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-canvas/90 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-run-wizard-title"
      aria-describedby="first-run-wizard-body"
    >
      <Card padding="xl" className="w-full max-w-lg border-accent-breeze/30">
        <Eyebrow className="text-accent-breeze">Welcome to KshetraNetra</Eyebrow>
        <h2 id="first-run-wizard-title" className="mt-2 font-sans text-display-xs text-ink">
          Let&apos;s Get Started
        </h2>
        <p id="first-run-wizard-body" className="mt-2 text-body-sm text-body-mid">
          The game master needs an LLM engine before anyone can play. Pick a
          provider and add its key in the simulation engine settings.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline-sm" onClick={handleDismiss} type="button">
            Skip for now
          </Button>
          <Button autoFocus variant="primary" onClick={handleConfigure} type="button">
            Configure engine
          </Button>
        </div>
      </Card>
    </div>
  );
}
