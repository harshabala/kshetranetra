'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const router = useRouter();
  const { login, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSubmitting(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch {
      // error is set by useAuth
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center font-mono relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#00ff41 1px, transparent 1px), linear-gradient(90deg, #00ff41 1px, transparent 1px)',
          backgroundSize: '50px 50px',
        }}
      />
      <div className="absolute top-6 left-6 w-12 h-12 border-t-2 border-l-2 border-[#00ff41]/30" />
      <div className="absolute top-6 right-6 w-12 h-12 border-t-2 border-r-2 border-[#00ff41]/30" />
      <div className="absolute bottom-6 left-6 w-12 h-12 border-b-2 border-l-2 border-[#00ff41]/30" />
      <div className="absolute bottom-6 right-6 w-12 h-12 border-b-2 border-r-2 border-[#00ff41]/30" />

      <div className="relative w-full max-w-md px-8">
        <div className="text-center mb-10">
          <div className="text-[10px] text-[#00ff41]/50 tracking-[0.5em] uppercase mb-3">
            Secure Access Terminal
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase">KshetraNetra</h1>
          <p className="text-xs text-white/30 mt-2">Geopolitical Intelligence Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-black/40 border border-white/10 p-6 space-y-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 bg-[#00ff41] rounded-full animate-pulse" />
              <span className="text-[9px] text-[#00ff41] tracking-widest uppercase font-bold">
                Authentication Required
              </span>
            </div>

            {error && (
              <div className="bg-[#ff0040]/10 border border-[#ff0040]/30 p-3 text-[#ff0040] text-xs">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[9px] text-white/40 tracking-widest uppercase block">
                Operator Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-black/60 border border-white/10 text-white text-sm px-4 py-3 font-mono focus:border-[#00ff41]/50 focus:outline-none transition-colors placeholder:text-white/15"
                placeholder="operator@command.mil"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] text-white/40 tracking-widest uppercase block">
                Access Code
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-black/60 border border-white/10 text-white text-sm px-4 py-3 font-mono focus:border-[#00ff41]/50 focus:outline-none transition-colors placeholder:text-white/15"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#00ff41]/10 border border-[#00ff41]/30 text-[#00ff41] text-sm font-bold uppercase tracking-widest hover:bg-[#00ff41]/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? 'AUTHENTICATING...' : 'AUTHENTICATE'}
          </button>
        </form>

        <div className="text-center mt-6">
          <span className="text-xs text-white/20">No credentials? </span>
          <Link
            href="/register"
            className="text-xs text-[#00ff41]/60 hover:text-[#00ff41] transition-colors uppercase tracking-wider"
          >
            Request Access
          </Link>
        </div>

        <div className="text-center mt-8 text-[8px] text-white/10 tracking-[0.5em] uppercase">
          Classification: Restricted
        </div>
      </div>
    </div>
  );
}
