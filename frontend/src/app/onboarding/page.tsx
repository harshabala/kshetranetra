'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthManager } from '@/lib/auth';
import { getLLMSettings } from '@/lib/api';
import PageWrapper from '@/components/PageWrapper';

const STEPS = ['Account', 'Engine check', 'Launch tutorial'] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [authed, setAuthed] = useState(false);
  const [engineReady, setEngineReady] = useState<boolean | null>(null);

  useEffect(() => {
    setAuthed(AuthManager.isAuthenticated());
  }, []);

  useEffect(() => {
    if (!authed || step < 1) return;
    getLLMSettings()
      .then((s) => setEngineReady(s.engine_ready ?? s.api_key_set))
      .catch(() => setEngineReady(false));
  }, [authed, step]);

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
              className={`flex-1 text-center py-2 rounded font-mono text-[9px] tracking-widest border ${
                i === step
                  ? 'border-[#c9983a] bg-[#c9983a]/10 text-[#c9983a]'
                  : i < step
                    ? 'border-hud-green/30 text-hud-green'
                    : 'border-white/10 text-white/30'
              }`}
            >
              {i + 1}. {label}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="hud-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-lg text-white font-semibold">Secure account</h2>
            <p className="text-sm text-white/60">
              War Room and simulations require JWT authentication. All runs are tenant-scoped.
            </p>
            {authed ? (
              <p className="text-hud-green font-mono text-xs">✓ Signed in</p>
            ) : (
              <div className="flex gap-3">
                <Link href="/login?next=/onboarding" className="px-4 py-2 border border-[#c9983a]/50 text-[#c9983a] text-xs rounded">
                  SIGN IN
                </Link>
                <Link href="/register?next=/onboarding" className="px-4 py-2 border border-white/20 text-xs rounded">
                  REGISTER
                </Link>
              </div>
            )}
            <button
              type="button"
              disabled={!authed}
              onClick={() => setStep(1)}
              className="px-6 py-2 bg-white text-black rounded-full text-xs font-semibold disabled:opacity-40"
            >
              CONTINUE
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="hud-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-lg text-white font-semibold">Simulation engine</h2>
            {engineReady === null && (
              <p className="font-mono text-xs text-[#c9983a] animate-pulse">Checking LLM configuration…</p>
            )}
            {engineReady === true && (
              <p className="text-hud-green font-mono text-xs">✓ API key configured — ready for live runs</p>
            )}
            {engineReady === false && (
              <>
                <p className="text-sm text-white/60">
                  Engine not configured. You can still explore intel pages; live enrichment may fail until a key is set.
                </p>
                <Link href="/settings/llm" className="inline-block text-[#c9983a] text-xs underline">
                  Configure in-app →
                </Link>
              </>
            )}
            <button type="button" onClick={() => setStep(2)} className="px-6 py-2 bg-white text-black rounded-full text-xs font-semibold">
              CONTINUE
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="hud-panel p-6 rounded-2xl space-y-4">
            <h2 className="text-lg text-white font-semibold">Launch tutorial</h2>
            <p className="text-sm text-white/60">
              Open War Room with a sample prompt. Target: first successful simulation within one session (track time-to-success in your notes).
            </p>
            <Link
              href="/war-room"
              className="inline-block px-8 py-3 bg-[#c9983a] text-black rounded-full text-sm font-semibold tracking-widest"
            >
              OPEN WAR ROOM
            </Link>
            <button type="button" onClick={complete} className="block text-xs text-white/40 underline mt-4">
              Mark onboarding complete
            </button>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}