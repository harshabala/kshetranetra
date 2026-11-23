'use client';

import React from 'react';

export default function DemoDataBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-2 font-mono text-[11px] tracking-caption-mono-sm uppercase text-accent-sunset border border-hairline/35 bg-canvas-soft px-3 py-1.5 rounded ${className}`}
      role="status"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-accent-sunset animate-pulse" />
      DEMO DATA — LIVE API UNAVAILABLE
    </div>
  );
}