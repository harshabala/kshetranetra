'use client';

import { useEffect } from 'react';
import { formatUserFacingError, isChunkLoadError, reloadApp } from '@/lib/chunk-error';
import { captureException } from '@/lib/sentry';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, {
      component: 'app-error',
      extra: error.digest ? { digest: error.digest } : undefined,
    });
    console.error(error);
  }, [error]);

  const friendlyMessage = formatUserFacingError(error.message);
  const chunkError = isChunkLoadError(error.message);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 font-mono">
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(255,0,64,0.04)_0px,rgba(255,0,64,0.04)_1px,transparent_1px,transparent_2px)]" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.75)_100%)]" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2 text-hostile">
          <span className="text-lg" aria-hidden>
            ⚠
          </span>
          <h1 className="text-xl font-normal uppercase tracking-wider">System error</h1>
          <span className="text-lg" aria-hidden>
            ⚠
          </span>
        </div>

        <p className="mb-4 text-center text-[11px] uppercase tracking-wider text-accent-sunset">
          Critical malfunction detected
        </p>

        <div className="mb-6 rounded-sm border border-hostile/40 bg-canvas-soft p-4 text-left">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-hostile">Error message</p>
          <p className="text-sm leading-relaxed text-ink/80 break-words">{friendlyMessage}</p>
          {error.digest ? (
            <p className="mt-3 font-mono text-[10px] text-body-mid">ID: {error.digest}</p>
          ) : null}
        </div>

        <p className="mb-6 text-center text-xs leading-relaxed text-body-mid">
          {chunkError
            ? 'This usually clears after a full reload when the app was just updated.'
            : 'A critical system failure has occurred. Try reinitializing or return to the dashboard.'}
        </p>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => (chunkError ? reloadApp() : reset())}
            className="block w-full rounded-sm border border-hostile/50 bg-hostile/10 px-6 py-3 text-sm uppercase tracking-wider text-hostile transition hover:bg-hostile/20"
          >
            {chunkError ? 'Reload application' : 'Reinitialize system'}
          </button>
          <a
            href="/dashboard"
            className="block rounded-sm border border-hairline bg-canvas-soft px-6 py-3 text-center text-sm uppercase tracking-wider text-ink transition hover:bg-canvas-mid/40"
          >
            Return to dashboard
          </a>
        </div>

        <div className="mt-8 space-y-1 text-center text-[10px] text-ink/25">
          <p>Timestamp: {new Date().toISOString()}</p>
          <p>Status: critical · Action: manual intervention required</p>
        </div>
      </div>
    </div>
  );
}