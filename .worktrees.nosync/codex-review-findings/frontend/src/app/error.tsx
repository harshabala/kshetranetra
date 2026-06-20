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
    console.error(error);
  }, [error]);

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden">
      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(255,0,64,0.05)_0px,rgba(255,0,64,0.05)_1px,transparent_1px,transparent_2px)]" />

      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]" />

      <div className="relative z-10 text-center max-w-xl">
        <div className="text-6xl font-bold text-[#ff0040] mb-4 tracking-widest animate-pulse">
          ⚠ SYSTEM ERROR ⚠
        </div>
        <div className="text-lg text-[#ffbf00] mb-4 tracking-wider uppercase">
          CRITICAL MALFUNCTION DETECTED
        </div>

        {/* Error details box */}
        <div className="bg-black border border-[#ff0040]/50 p-6 mb-6 text-left">
          <div className="text-[#ff0040] text-xs font-mono mb-2 uppercase tracking-wider">Error Message</div>
          <div className="text-white/70 text-sm font-mono break-words mb-4">
            {error.message || 'An unknown error occurred'}
          </div>
          {error.digest && (
            <>
              <div className="text-[#ff0040] text-xs font-mono mb-2 uppercase tracking-wider">Error ID</div>
              <div className="text-white/50 text-xs font-mono">{error.digest}</div>
            </>
          )}
        </div>

        <div className="text-white/50 text-xs mb-8 leading-relaxed">
          A critical system failure has occurred. Please contact your intelligence officer for assistance.
        </div>

        <div className="space-y-3">
          <button
            onClick={() => reset()}
            className="block w-full px-6 py-3 bg-[#ff0040]/10 border border-[#ff0040]/50 text-[#ff0040] hover:bg-[#ff0040]/20 transition-colors uppercase text-sm tracking-wider"
          >
            Reinitialize System
          </button>
          <a
            href="/dashboard"
            className="block px-6 py-3 bg-[#00ff41]/10 border border-[#00ff41]/50 text-[#00ff41] hover:bg-[#00ff41]/20 transition-colors uppercase text-sm tracking-wider"
          >
            Return to Dashboard
          </a>
        </div>

        <div className="mt-8 text-[10px] text-white/20 space-y-1">
          <div>TIMESTAMP: {new Date().toISOString()}</div>
          <div>STATUS: CRITICAL</div>
          <div>ACTION: MANUAL INTERVENTION REQUIRED</div>
        </div>
      </div>
    </div>
  );
}
