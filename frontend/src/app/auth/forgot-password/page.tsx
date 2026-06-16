'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import { Button, Card, Input, SectionHeader } from '@/components/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const result = await fetchApi<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <SectionHeader
            eyebrow="PASSWORD RECOVERY"
            title="KshetraNetra"
            subtitle="Request a reset link"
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
            {error && (
              <div className="border border-hostile/50 bg-canvas-soft p-3 rounded-sm">
                <div className="text-hostile text-body-sm">{error}</div>
              </div>
            )}
            {message && (
              <div className="border border-accent-breeze/40 bg-canvas-soft p-3 rounded-sm">
                <div className="text-accent-breeze text-body-sm">{message}</div>
              </div>
            )}
            <Button type="submit" variant="primary" disabled={loading} className="w-full py-3">
              {loading ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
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