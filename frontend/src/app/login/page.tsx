'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { safeNextPath } from '@/lib/redirect';
import { hudClasses } from '@/lib/design-tokens';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'));
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await login({ email, password });
    if (success) {
      router.push(next);
    }
  };

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,255,65,0.03)_0px,rgba(0,255,65,0.03)_1px,transparent_1px,transparent_2px)]" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.7)_100%)]" />

      <div className="relative z-10 max-w-md w-full px-4">
        <div className="text-center mb-8">
          <div className="text-3xl font-bold text-hud-green tracking-widest mb-2">KSHETRANETRA</div>
          <div className="text-sm text-hud-amber tracking-wider uppercase">SECURE AUTHENTICATION</div>
        </div>

        <form onSubmit={handleSubmit} className="bg-black border border-hud-green/30 p-8 space-y-5">
          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Clearance Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@defense.gov"
              className={hudClasses.authInput}
              required
            />
          </div>

          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Security Credentials
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className={hudClasses.authInput}
              required
            />
          </div>

          {error && (
            <div className="bg-hud-red/10 border border-hud-red/50 p-3 rounded-sm">
              <div className="text-hud-red text-xs">{error}</div>
            </div>
          )}

          <button type="submit" disabled={loading} className={hudClasses.authButton}>
            {loading ? 'AUTHENTICATING...' : 'AUTHENTICATE'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-white/60 mb-3">No account yet?</p>
          <Link
            href="/register"
            className="inline-flex items-center justify-center px-8 py-3 border border-hud-green/50 bg-hud-green/10 text-hud-green text-xs font-bold tracking-[0.2em] uppercase hover:bg-hud-green/20 transition-colors"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-8 text-center text-[10px] text-white/30 space-y-1">
          <div>SECURE COMMUNICATION CHANNEL ESTABLISHED</div>
          <div>ALL TRANSMISSIONS ARE MONITORED AND LOGGED</div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-black flex items-center justify-center text-hud-green font-mono text-xs">
          LOADING…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}