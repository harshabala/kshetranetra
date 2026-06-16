'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { Button, Card, SectionHeader } from '@/components/ui';

function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Check the link in your email.');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const result = await fetchApi<{ message: string }>('/api/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (!cancelled) {
          setStatus('success');
          setMessage(result.message || 'Email verified successfully');
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Verification failed');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="w-full min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <SectionHeader
            eyebrow="EMAIL VERIFICATION"
            title="KshetraNetra"
            subtitle="Confirm your email address"
            eyebrowClassName="font-mono text-caption-mono uppercase tracking-caption-mono text-body-mid mb-3"
            titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink mb-2"
            subtitleClassName="font-sans text-body-sm text-body-mid"
          />
        </div>

        <Card padding="none" className="p-8 text-center">
          {status === 'loading' && (
            <p className="text-body-sm text-body-mid font-mono">Verifying…</p>
          )}
          {status !== 'loading' && (
            <p
              className={`text-body-sm ${status === 'success' ? 'text-accent-breeze' : 'text-hostile'}`}
              role="alert"
            >
              {message}
            </p>
          )}
          <div className="mt-6">
            <Button variant="outline" href="/login">
              Sign in
            </Button>
          </div>
          {status === 'error' && (
            <p className="mt-4 text-body-sm text-body-mid">
              Need a new link?{' '}
              <Link href="/settings" className="text-ink underline hover:text-body">
                Resend from Settings
              </Link>
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-body-mid font-mono text-body-sm">
          Loading…
        </div>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  );
}