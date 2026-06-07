'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, isApiError } from '@/lib/api-errors';
import { Button } from '@/components/ui';

function resolveError(err: string | ApiError | null): ApiError | null {
  if (!err) return null;
  if (isApiError(err)) return err;
  if (err.includes('401')) return new ApiError('Sign in required to access this resource.', 'AUTH_REQUIRED', 401);
  if (err.toLowerCase().includes('engine') || err.toLowerCase().includes('llm')) {
    return new ApiError(err, 'ENGINE_NOT_CONFIGURED', 503);
  }
  return new ApiError(err, 'UNKNOWN', 0);
}

export default function ApiErrorBanner({ error }: { error: string | ApiError | null }) {
  const { isGuest, devGuestMode } = useAuth();
  const apiErr = resolveError(error);
  if (!apiErr) return null;

  const guestAuthBlocked = isGuest && apiErr.code === 'AUTH_REQUIRED';

  return (
    <div className="border border-hostile/30 border-l-[3px] border-l-hostile bg-hostile/5 px-5 py-4 mb-6 rounded-r">
      <div className="font-mono text-[10px] tracking-caption-mono-sm uppercase text-hostile font-normal">
        {guestAuthBlocked ? 'GUEST MODE LIMIT' : apiErr.code.replace(/_/g, ' ')}
      </div>
      <div className="font-mono text-[11px] text-body/80 mt-1">
        {guestAuthBlocked
          ? 'You are browsing as a guest. This page is visible, but live API actions (simulation launch, saving data) need a real account once auth is fixed.'
          : apiErr.message}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {apiErr.code === 'AUTH_REQUIRED' && !isGuest && (
          <Button variant="outline-sm" href="/login?next=/war-room" className="text-accent-sunset">
            SIGN IN
          </Button>
        )}
        {guestAuthBlocked && devGuestMode && (
          <Button variant="outline-sm" href="/settings/llm" className="text-accent-sunset">
            CONFIGURE ENGINE
          </Button>
        )}
        {(apiErr.code === 'ENGINE_NOT_CONFIGURED' || apiErr.code === 'LLM_UNAVAILABLE') && (
          <Button variant="outline-sm" href="/settings/llm" className="text-accent-sunset">
            CONFIGURE ENGINE
          </Button>
        )}
        <Button variant="outline-sm" href="/help" className="text-ink/70">
          HELP
        </Button>
      </div>
    </div>
  );
}