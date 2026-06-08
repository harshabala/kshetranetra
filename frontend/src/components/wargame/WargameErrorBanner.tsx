'use client';

import Link from 'next/link';
import { Button } from '@/components/ui';
import { ApiError, classifyWargameError, isApiError } from '@/lib/api-errors';

interface WargameErrorBannerProps {
  error: string | ApiError | null;
  onRetry?: () => void;
}

export default function WargameErrorBanner({ error, onRetry }: WargameErrorBannerProps) {
  if (!error) return null;

  const apiErr = isApiError(error) ? error : classifyWargameError(error);

  const title =
    apiErr.code === 'AUTH_REQUIRED'
      ? 'Sign in required'
      : apiErr.code === 'RATE_LIMITED'
        ? 'Rate limited'
        : apiErr.code === 'LLM_UNAVAILABLE' || apiErr.code === 'ENGINE_NOT_CONFIGURED'
          ? 'Engine unreachable'
          : apiErr.code === 'INVALID_SCENE'
            ? 'Invalid scene'
            : 'Something went wrong';

  return (
    <div
      role="alert"
      className="rounded-sm border border-hostile/30 bg-canvas-soft p-4"
    >
      <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-hostile">
        {title}
      </p>
      <p className="mt-2 font-mono text-body-sm text-body-mid">{apiErr.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {apiErr.code === 'AUTH_REQUIRED' ? (
          <Button variant="outline-sm" href="/login?next=/play" className="text-accent-sunset">
            Sign in
          </Button>
        ) : null}
        {apiErr.code === 'RATE_LIMITED' ? (
          <Button
            variant="outline-sm"
            type="button"
            onClick={onRetry}
            className="text-accent-sunset"
          >
            Retry shortly
          </Button>
        ) : null}
        {(apiErr.code === 'LLM_UNAVAILABLE' || apiErr.code === 'ENGINE_NOT_CONFIGURED') && (
          <Button variant="outline-sm" href="/settings/llm" className="text-accent-sunset">
            Open engine settings
          </Button>
        )}
        {apiErr.code === 'INVALID_SCENE' && onRetry ? (
          <Button variant="outline-sm" type="button" onClick={onRetry} className="text-accent-sunset">
            Retry turn
          </Button>
        ) : null}
        {apiErr.code === 'UNKNOWN' && onRetry ? (
          <Button variant="outline-sm" type="button" onClick={onRetry} className="text-accent-sunset">
            Retry
          </Button>
        ) : null}
        <Link
          href="/help"
          className="inline-flex items-center rounded-sm border border-hairline px-3 py-1.5 font-mono text-[10px] text-body-mid hover:text-ink"
        >
          Help
        </Link>
      </div>
    </div>
  );
}