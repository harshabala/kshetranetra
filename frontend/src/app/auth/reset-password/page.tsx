'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { Button, Card, Input, SectionHeader } from '@/components/ui';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Missing reset token. Use the link from your email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await fetchApi<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: password }),
      });
      setSuccess(true);
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <SectionHeader
            eyebrow="PASSWORD RESET"
            title="KshetraNetra"
            subtitle="Choose a new password"
            eyebrowClassName="font-mono text-caption-mono uppercase tracking-caption-mono text-body-mid mb-3"
            titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink mb-2"
            subtitleClassName="font-sans text-body-sm text-body-mid"
          />
        </div>

        <Card padding="none" className="p-8">
          {success ? (
            <p className="text-body-sm text-accent-breeze text-center" role="status">
              Password reset successfully. Redirecting to sign in…
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                id="password"
                label="New password (min 8 characters)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <Input
                id="confirmPassword"
                label="Confirm new password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              {error && (
                <div className="border border-hostile/50 bg-canvas-soft p-3 rounded-sm">
                  <div className="text-hostile text-body-sm">{error}</div>
                </div>
              )}
              <Button type="submit" variant="primary" disabled={loading} className="w-full py-3">
                {loading ? 'Resetting…' : 'Reset password'}
              </Button>
            </form>
          )}
          <div className="mt-6 text-center text-body-sm text-body-mid">
            <Link href="/login" className="text-ink underline hover:text-body">
              Back to sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-body-mid font-mono text-body-sm">
          Loading…
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}