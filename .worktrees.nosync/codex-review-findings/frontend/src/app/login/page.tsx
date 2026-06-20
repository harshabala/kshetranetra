'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await login({ email, password });
    if (success) {
      router.push('/dashboard');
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
          <div className="text-3xl font-bold text-[#00ff41] tracking-widest mb-2">
            KSHETRANETRA
          </div>
          <div className="text-sm text-[#ffbf00] tracking-wider uppercase">
            INTELLIGENCE LOGIN
          </div>
        </div>

        {/* Form Box */}
        <form
          onSubmit={handleSubmit}
          className="bg-black border border-[#00ff41]/30 p-8 space-y-6"
        >
          {/* Email Input */}
          <div>
            <label className="text-[#00ff41] text-xs tracking-widest uppercase block mb-2">
              Clearance Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@defense.gov"
              className="w-full bg-black border border-[#00ff41]/50 text-[#00ff41] px-4 py-2 placeholder-[#00ff41]/30 focus:outline-none focus:border-[#00ff41] transition-colors"
              required
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="text-[#00ff41] text-xs tracking-widest uppercase block mb-2">
              Security Credentials
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full bg-black border border-[#00ff41]/50 text-[#00ff41] px-4 py-2 placeholder-[#00ff41]/30 focus:outline-none focus:border-[#00ff41] transition-colors"
              required
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-[#ff0040]/10 border border-[#ff0040]/50 p-3 rounded-sm">
              <div className="text-[#ff0040] text-xs">{error}</div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#00ff41]/10 border border-[#00ff41]/50 text-[#00ff41] py-3 hover:bg-[#00ff41]/20 transition-colors uppercase text-sm tracking-wider font-bold disabled:opacity-50"
          >
            {loading ? 'AUTHENTICATING...' : 'AUTHENTICATE'}
          </button>

          {/* Register Link */}
          <div className="text-center text-xs text-white/50 pt-4 border-t border-white/10">
            No clearance yet?{' '}
            <Link href="/register" className="text-[#00ff41] hover:text-[#00ff41]/80 underline">
              Request Access
            </Link>
          </div>
        </form>

        {/* Footer Info */}
        <div className="mt-8 text-center text-[10px] text-white/30 space-y-1">
          <div>SECURE COMMUNICATION CHANNEL ESTABLISHED</div>
          <div>ALL TRANSMISSIONS ARE MONITORED AND LOGGED</div>
        </div>
      </div>
    </div>
  );
}
