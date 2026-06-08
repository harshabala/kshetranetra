'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { safeNextPath } from '@/lib/redirect';
import { Button, Card, Input, SectionHeader } from '@/components/ui';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'), '/onboarding');
  const { register, loading, error, continueAsGuest, devGuestMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (password !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setValidationError('Password must be at least 8 characters');
      return;
    }

    const success = await register({
      email,
      password,
      display_name: displayName || undefined,
      password_confirm: confirmPassword,
    });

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
            eyebrow="ACCESS REQUEST"
            title="KshetraNetra"
            subtitle="Create your account"
            eyebrowClassName="font-mono text-caption-mono uppercase tracking-caption-mono text-body-mid mb-3"
            titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink mb-2"
            subtitleClassName="font-sans text-body-sm text-body-mid"
          />
        </div>

        <Card padding="none" className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              id="displayName"
              label="Display name (optional)"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Agent designation"
              autoComplete="name"
            />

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

            <Input
              id="password"
              label="Password (min 8 characters)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              autoComplete="new-password"
              required
            />

            <Input
              id="confirmPassword"
              label="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••"
              autoComplete="new-password"
              required
            />

            {(error || validationError) && (
              <div className="border border-hostile/50 bg-canvas-soft p-3 rounded-sm">
                <div className="text-hostile text-body-sm">{error || validationError}</div>
              </div>
            )}

            <Button type="submit" variant="primary" disabled={loading} className="w-full py-3">
              {loading ? 'Creating account…' : 'Create account'}
            </Button>

            <div className="text-center text-body-sm text-body-mid pt-4 border-t border-hairline">
              Already have an account?{' '}
              <Link href="/login" className="text-ink hover:text-body underline">
                Sign in
              </Link>
            </div>
          </form>
        </Card>

        {devGuestMode && (
          <div className="mt-5 space-y-3">
            <Button type="button" variant="outline" onClick={handleGuest} className="w-full">
              Continue as guest
            </Button>
            <p className="text-body-sm text-body-mid text-center leading-relaxed">
              Skip registration for now and browse the app locally.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-canvas flex items-center justify-center text-body-mid font-mono text-body-sm">
          Loading…
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}