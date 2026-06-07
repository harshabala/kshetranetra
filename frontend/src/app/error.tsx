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
    <div className="w-full h-screen bg-canvas flex items-center justify-center font-mono relative overflow-hidden">
      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(255,0,64,0.05)_0px,rgba(255,0,64,0.05)_1px,transparent_1px,transparent_2px)]" />

      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]" />

      <div className="relative z-10 text-center max-w-xl">
        <div className="text-6xl font-normal text-hostile mb-4 tracking-caption-mono-sm animate-pulse">
          ⚠ SYSTEM ERROR ⚠
        </div>
        <div className="text-lg text-accent-sunset mb-4 tracking-wider uppercase">
          CRITICAL MALFUNCTION DETECTED
        </div>

        {/* Error details box */}
        <div className="bg-canvas border border-hostile/50 p-6 mb-6 text-left">
          <div className="text-hostile text-xs font-mono mb-2 uppercase tracking-wider">Error Message</div>
          <div className="text-ink/70 text-sm font-mono break-words mb-4">
            {error.message || 'An unknown error occurred'}
          </div>
          {error.digest && (
            <>
              <div className="text-hostile text-xs font-mono mb-2 uppercase tracking-wider">Error ID</div>
              <div className="text-body-mid text-xs font-mono">{error.digest}</div>
            </>
          )}
        </div>

        <div className="text-body-mid text-xs mb-8 leading-relaxed">
          A critical system failure has occurred. Please contact your intelligence officer for assistance.
        </div>

        <div className="space-y-3">
          <button
            onClick={() => reset()}
            className="block w-full px-6 py-3 bg-hostile/10 border border-hostile/50 text-hostile hover:bg-hostile/20 transition-colors uppercase text-sm tracking-wider"
          >
            Reinitialize System
          </button>
          <a
            href="/dashboard"
            className="block px-6 py-3 bg-canvas-soft border border-hairline text-ink hover:bg-canvas-soft transition-colors uppercase text-sm tracking-wider"
          >
            Return to Dashboard
          </a>
        </div>

        <div className="mt-8 text-[10px] text-ink/20 space-y-1">
          <div>TIMESTAMP: {new Date().toISOString()}</div>
          <div>STATUS: CRITICAL</div>
          <div>ACTION: MANUAL INTERVENTION REQUIRED</div>
        </div>
      </div>
    </div>
  );
}
