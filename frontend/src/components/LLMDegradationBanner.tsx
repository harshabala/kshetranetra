'use client';

import { Button, Eyebrow } from '@/components/ui';
import type { LLMDegradationInfo } from '@/lib/wargame';

interface LLMDegradationBannerProps {
  degradation: LLMDegradationInfo | null | undefined;
  /** Configured provider when API omits configured_provider (settings status). */
  configuredProvider?: string | null;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

export default function LLMDegradationBanner({
  degradation,
  configuredProvider,
  onRetry,
  isRetrying = false,
  className = '',
}: LLMDegradationBannerProps) {
  if (!degradation?.degraded) return null;

  const configured = degradation.configured_provider ?? configuredProvider ?? null;
  const active = degradation.active_provider ?? null;
  const showRouting = Boolean(active && configured && active !== configured);

  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-sm border border-accent-twilight/35 bg-accent-twilight/5 p-4 ${className}`.trim()}
    >
      <Eyebrow className="text-accent-twilight">LLM provider failover</Eyebrow>
      {degradation.message ? (
        <p className="mt-2 font-sans text-body-sm text-ink">{degradation.message}</p>
      ) : (
        <p className="mt-2 font-sans text-body-sm text-ink">
          The simulation engine is using a fallback LLM provider because the configured provider is
          unavailable.
        </p>
      )}
      {showRouting ? (
        <p className="mt-2 font-mono text-[11px] text-body-mid">
          Active provider: <span className="text-accent-twilight">{active}</span>
          {' · '}
          Configured provider: <span className="text-ink/80">{configured}</span>
        </p>
      ) : null}
      {onRetry ? (
        <div className="mt-3">
          <Button
            variant="outline-sm"
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
          >
            {isRetrying ? 'Retrying…' : 'Try again'}
          </Button>
        </div>
      ) : null}
    </section>
  );
}