'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { safeNextPath } from '@/lib/redirect';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get('next'), '/onboarding');
  const { register, loading, error } = useAuth();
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

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden">
      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,255,65,0.03)_0px,rgba(0,255,65,0.03)_1px,transparent_1px,transparent_2px)]" />

      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.7)_100%)]" />

      <div className="relative z-10 max-w-md w-full">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="text-3xl font-bold text-hud-green tracking-widest mb-2">
            KSHETRANETRA
          </div>
          <div className="text-sm text-hud-amber tracking-wider uppercase">
            ACCESS REQUEST FORM
          </div>
        </div>

        {/* Form Box */}
        <form
          onSubmit={handleSubmit}
          className="bg-black border border-hud-green/30 p-8 space-y-5"
        >
          {/* Display Name Input */}
          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Call Sign (Optional)
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="AGENT DESIGNATION"
              className="w-full bg-black border border-hud-green/50 text-hud-green px-4 py-2 placeholder-hud-green/30 focus:outline-none focus:border-hud-green transition-colors"
            />
          </div>

          {/* Email Input */}
          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Official Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@defense.gov"
              className="w-full bg-black border border-hud-green/50 text-hud-green px-4 py-2 placeholder-hud-green/30 focus:outline-none focus:border-hud-green transition-colors"
              required
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Security Code (Min 8 chars)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full bg-black border border-hud-green/50 text-hud-green px-4 py-2 placeholder-hud-green/30 focus:outline-none focus:border-hud-green transition-colors"
              required
            />
          </div>

          {/* Confirm Password Input */}
          <div>
            <label className="text-hud-green text-xs tracking-widest uppercase block mb-2">
              Confirm Code
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full bg-black border border-hud-green/50 text-hud-green px-4 py-2 placeholder-hud-green/30 focus:outline-none focus:border-hud-green transition-colors"
              required
            />
          </div>

          {/* Error Messages */}
          {(error || validationError) && (
            <div className="bg-hud-red/10 border border-hud-red/50 p-3 rounded-sm">
              <div className="text-hud-red text-xs">{error || validationError}</div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-hud-green/10 border border-hud-green/50 text-hud-green py-3 hover:bg-hud-green/20 transition-colors uppercase text-sm tracking-wider font-bold disabled:opacity-50"
          >
            {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
          </button>

          {/* Login Link */}
          <div className="text-center text-xs text-white/50 pt-4 border-t border-white/10">
            Already have clearance?{' '}
            <Link href="/login" className="text-hud-green hover:text-hud-green/80 underline">
              Sign In
            </Link>
          </div>
        </form>

        {/* Footer Info */}
        <div className="mt-8 text-center text-[10px] text-white/30 space-y-1">
          <div>SECURE APPLICATION CHANNEL ESTABLISHED</div>
          <div>REQUESTS SUBMITTED TO DEFENSE INTELLIGENCE</div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center text-hud-green font-mono text-xs">LOADING…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
