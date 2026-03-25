'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[SYSTEM ERROR]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center font-mono relative overflow-hidden">
      <div className="absolute top-[20%] left-0 w-full h-[1px] bg-[#ff0040]/20" />
      <div className="absolute top-[45%] left-0 w-full h-[1px] bg-[#ff0040]/15" />
      <div className="absolute top-[73%] left-0 w-full h-[1px] bg-[#ff0040]/10" />

      <div className="absolute top-6 left-6 w-12 h-12 border-t-2 border-l-2 border-[#ff0040]/40" />
      <div className="absolute top-6 right-6 w-12 h-12 border-t-2 border-r-2 border-[#ff0040]/40" />
      <div className="absolute bottom-6 left-6 w-12 h-12 border-b-2 border-l-2 border-[#ff0040]/40" />
      <div className="absolute bottom-6 right-6 w-12 h-12 border-b-2 border-r-2 border-[#ff0040]/40" />

      <div className="relative text-center space-y-8 max-w-2xl px-8">
        <div className="space-y-2">
          <div className="inline-block px-4 py-1 bg-[#ff0040]/10 border border-[#ff0040]/30">
            <span className="text-[10px] text-[#ff0040] tracking-[0.5em] uppercase font-bold animate-pulse">
              Critical System Error
            </span>
          </div>
          <h1 className="text-4xl font-black text-white/90 tracking-tighter uppercase">
            System Malfunction
          </h1>
          <p className="text-sm text-white/30">
            An unexpected error has been detected in the operational systems.
          </p>
        </div>

        <div className="text-left bg-black/60 border border-[#ff0040]/20 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#ff0040] rounded-full animate-pulse" />
            <span className="text-[9px] text-[#ff0040] tracking-widest uppercase font-bold">
              Error Log
            </span>
          </div>
          <div className="bg-black/40 p-3 border border-white/5 overflow-x-auto">
            <pre className="text-[11px] text-[#ff0040]/70 whitespace-pre-wrap break-all">
              {error.message || 'Unknown system error'}
            </pre>
          </div>
          {error.digest && (
            <div className="text-[9px] text-white/20">
              <span className="text-white/30">Error ID:</span> {error.digest}
            </div>
          )}
          <div className="text-[9px] text-white/20">
            <span className="text-white/30">Timestamp:</span> {new Date().toISOString()}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          <div className="bg-black/40 border border-white/5 p-2 text-center">
            <div className="text-[7px] text-white/20 tracking-widest uppercase">Core</div>
            <div className="text-xs text-[#ff0040] font-bold mt-1">FAULT</div>
          </div>
          <div className="bg-black/40 border border-white/5 p-2 text-center">
            <div className="text-[7px] text-white/20 tracking-widest uppercase">Network</div>
            <div className="text-xs text-[#00ff41] font-bold mt-1">OK</div>
          </div>
          <div className="bg-black/40 border border-white/5 p-2 text-center">
            <div className="text-[7px] text-white/20 tracking-widest uppercase">Database</div>
            <div className="text-xs text-[#00ff41] font-bold mt-1">OK</div>
          </div>
          <div className="bg-black/40 border border-white/5 p-2 text-center">
            <div className="text-[7px] text-white/20 tracking-widest uppercase">Recovery</div>
            <div className="text-xs text-[#ffbf00] font-bold mt-1">READY</div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            onClick={reset}
            className="px-6 py-3 bg-[#00ff41]/10 border border-[#00ff41]/30 text-[#00ff41] text-sm font-bold uppercase tracking-widest hover:bg-[#00ff41]/20 transition-colors"
          >
            Reinitialize System
          </button>
          <a
            href="/dashboard"
            className="px-6 py-3 bg-white/5 border border-white/10 text-white/50 text-sm font-bold uppercase tracking-widest hover:bg-white/10 transition-colors"
          >
            Return to Base
          </a>
        </div>

        <div className="text-[8px] text-white/10 tracking-[0.5em] uppercase">
          KshetraNetra Error Recovery Protocol
        </div>
      </div>
    </div>
  );
}
