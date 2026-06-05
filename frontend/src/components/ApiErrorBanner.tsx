'use client';

import React from 'react';
import Link from 'next/link';
import { ApiError, isApiError } from '@/lib/api-errors';

function resolveError(err: string | ApiError | null): ApiError | null {
  if (!err) return null;
  if (isApiError(err)) return err;
  if (err.includes('401')) return new ApiError('Sign in required.', 'AUTH_REQUIRED', 401);
  if (err.toLowerCase().includes('engine') || err.toLowerCase().includes('llm')) {
    return new ApiError(err, 'ENGINE_NOT_CONFIGURED', 503);
  }
  return new ApiError(err, 'UNKNOWN', 0);
}

export default function ApiErrorBanner({ error }: { error: string | ApiError | null }) {
  const apiErr = resolveError(error);
  if (!apiErr) return null;

  return (
    <div className="border border-[#b84444]/30 border-l-[3px] border-l-[#b84444] bg-[#b84444]/5 px-5 py-4 mb-6 rounded-r">
      <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#b84444] font-bold">
        {apiErr.code.replace(/_/g, ' ')}
      </div>
      <div className="font-mono text-[11px] text-[#ddd5c0]/80 mt-1">{apiErr.message}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {apiErr.code === 'AUTH_REQUIRED' && (
          <Link href="/login?next=/war-room" className="text-xs px-3 py-1.5 border border-[#c9983a]/50 text-[#c9983a] rounded hover:bg-[#c9983a]/10">
            SIGN IN
          </Link>
        )}
        {(apiErr.code === 'ENGINE_NOT_CONFIGURED' || apiErr.code === 'LLM_UNAVAILABLE') && (
          <Link href="/settings/llm" className="text-xs px-3 py-1.5 border border-[#c9983a]/50 text-[#c9983a] rounded hover:bg-[#c9983a]/10">
            CONFIGURE ENGINE
          </Link>
        )}
        <Link href="/help" className="text-xs px-3 py-1.5 border border-white/20 text-white/70 rounded hover:bg-white/5">
          HELP
        </Link>
      </div>
    </div>
  );
}