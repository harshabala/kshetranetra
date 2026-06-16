'use client';

import { Button } from '@/components/ui';
import { ApiError, resolveWargameRecovery } from '@/lib/api-errors';

interface WargameErrorBannerProps {
  error: string | ApiError | null;
  onRetry?: () => void;
}

export default function WargameErrorBanner({ error, onRetry }: WargameErrorBannerProps) {
  if (!error) return null;

  const recovery = resolveWargameRecovery(error);

  return (
    <div
      role="alert"
      className="rounded-sm border border-hostile/30 bg-canvas-soft p-4"
    >
      <p className="font-mono text-[12px] uppercase tracking-caption-mono-sm text-hostile">
        {recovery.title}
      </p>
      <p className="mt-2 font-mono text-body-sm text-body-mid">{recovery.message}</p>
      <div className="mt-3">
        {recovery.cta === 'signin' ? (
          <Button variant="outline-sm" href="/login?next=/play" className="text-accent-sunset">
            {recovery.ctaLabel}
          </Button>
        ) : null}
        {recovery.cta === 'settings' ? (
          <Button variant="outline-sm" href="/settings/llm" className="text-accent-sunset">
            {recovery.ctaLabel}
          </Button>
        ) : null}
        {recovery.cta === 'retry' && onRetry ? (
          <Button
            variant="outline-sm"
            type="button"
            onClick={onRetry}
            className="text-accent-sunset"
          >
            {recovery.ctaLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}