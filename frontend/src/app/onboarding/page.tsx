'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { getLLMSettings } from '@/lib/api';
import PageWrapper from '@/components/PageWrapper';
import { Button, Card, CardContent, Eyebrow, SectionHeader } from '@/components/ui';

const STEPS = ['Account', 'Engine check', 'Launch tutorial'] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, continueAsGuest, devGuestMode } = useAuth();
  const [step, setStep] = useState(0);
  const [engineReady, setEngineReady] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isAuthenticated || step < 1) return;
    getLLMSettings()
      .then((s) => setEngineReady(s.engine_ready ?? s.api_key_set))
      .catch(() => setEngineReady(false));
  }, [isAuthenticated, step]);

  const complete = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('kshetra_onboarding_done', '1');
    }
    router.push('/war-room');
  };

  return (
    <PageWrapper title="Analyst Onboarding" subtitle="Account → engine → first simulation">
      <div className="max-w-xl space-y-6 pb-16">
        <div className="flex gap-2">
          {STEPS.map((label, i) => (
            <div
              key={label}
              className={`flex-1 rounded-sm border py-2 text-center font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm ${i === step ? 'border-ink bg-canvas-soft text-accent-sunset' : i < step ? 'border-hairline text-ink' : 'border-hairline text-body-mid'}`}
            >
              {i + 1}. {label}
            </div>
          ))}
        </div>

        {step === 0 && (
          <Card padding="xl">
            <SectionHeader
              title="Secure account"
              subtitle="War Room and simulations require JWT authentication. All runs are tenant-scoped."
              titleClassName="font-sans text-display-xs font-normal text-ink"
              subtitleClassName="font-sans text-body-sm text-body-mid mt-2"
            />
            <CardContent className="mt-6 space-y-4">
              {isAuthenticated ? (
                <Eyebrow className="text-caption-mono-sm text-accent-breeze">✓ Signed in</Eyebrow>
              ) : (
                <div className="flex flex-wrap gap-3">
                  <Button href="/login?next=/onboarding" variant="outline">
                    Sign in
                  </Button>
                  <Button href="/register?next=/onboarding" variant="outline">
                    Register
                  </Button>
                  {devGuestMode && (
                    <Button type="button" variant="outline" onClick={() => void continueAsGuest()}>
                      Continue as guest
                    </Button>
                  )}
                </div>
              )}
              <Button type="button" disabled={!isAuthenticated} onClick={() => setStep(1)}>
                Continue
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 1 && (
          <Card padding="xl">
            <SectionHeader
              title="Simulation engine"
              titleClassName="font-sans text-display-xs font-normal text-ink"
            />
            <CardContent className="mt-6 space-y-4">
              {engineReady === null && (
                <Eyebrow className="animate-pulse text-caption-mono-sm text-accent-sunset">
                  Checking LLM configuration…
                </Eyebrow>
              )}
              {engineReady === true && (
                <Eyebrow className="text-caption-mono-sm text-accent-breeze">
                  ✓ API key configured — ready for live runs
                </Eyebrow>
              )}
              {engineReady === false && (
                <>
                  <p className="text-body-sm text-body-mid">
                    Engine not configured. You can still explore intel pages; live enrichment may fail until a key is set.
                  </p>
                  <Button href="/settings/llm" variant="outline-sm">
                    Configure in-app →
                  </Button>
                </>
              )}
              <Button type="button" onClick={() => setStep(2)}>
                Continue
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card padding="xl">
            <SectionHeader
              title="Launch tutorial"
              subtitle="Open War Room with a sample prompt. Target: first successful simulation within one session (track time-to-success in your notes)."
              titleClassName="font-sans text-display-xs font-normal text-ink"
              subtitleClassName="font-sans text-body-sm text-body-mid mt-2"
            />
            <CardContent className="mt-6 space-y-4">
              <Button variant="primary" href="/war-room">
                Open War Room
              </Button>
              <button
                type="button"
                onClick={complete}
                className="block text-body-sm text-body-mid underline"
              >
                Mark onboarding complete
              </button>
            </CardContent>
          </Card>
        )}
      </div>
    </PageWrapper>
  );
}