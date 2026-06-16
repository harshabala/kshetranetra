'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { safeNextPath } from '@/lib/redirect';
import { Button, Card, Input, SectionHeader } from '@/components/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'));
  const { login, loading, error, continueAsGuest, devGuestMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await login({ email, password });
    if (success) {
      router.push(next);
    }
  };

  const handleGuest = async () => {
    if (await continueAsGuest()) {
      router.push(next);
    }
  };

  return (
    <div className="w-full h-screen bg-canvas flex items-center justify-center relative overflow-hidden">
      <div className="relative z-10 max-w-md w-full px-4">
        <div className="text-center mb-8">
          <SectionHeader
            eyebrow="SECURE ACCESS"
            title="KshetraNetra"
            subtitle="Sign in to your account"
            eyebrowClassName="font-mono text-caption-mono uppercase tracking-caption-mono text-body-mid mb-3"
            titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink mb-2"
            subtitleClassName="font-sans text-body-sm text-body-mid"
          />
        </div>

        <Card padding="none" className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@defense.gov"
              autoComplete="email"
              required
            />

            <div>
              <Input
                id="password"
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                autoComplete="current-password"
                required
              />
              <div className="mt-2 text-right">
                <Button variant="outline" href="/auth/forgot-password" className="text-body-sm py-1 px-3">
                  Forgot password?
                </Button>
              </div>
            </div>

            {error && (
              <div className="border border-hostile/50 bg-canvas-soft p-3 rounded-sm">
                <div className="text-hostile text-body-sm">{error}</div>
              </div>
            )}

            <Button type="submit" variant="primary" disabled={loading} className="w-full py-3">
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </Card>

        {devGuestMode && (
          <div className="mt-5 space-y-3">
            <Button type="button" variant="outline" onClick={handleGuest} className="w-full">
              Continue as guest
            </Button>
            <p className="text-body-sm text-body-mid text-center leading-relaxed">
              Dev bypass — explore the UI without sign-up. War Room and live API calls still need the backend.
            </p>
          </div>
        )}

        <div className="mt-6 text-center">
          <p className="text-body-sm text-body-mid mb-3">No account yet?</p>
          <Button variant="outline" href="/register">
            Create account
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-canvas flex items-center justify-center text-body-mid font-mono text-body-sm">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}