'use client';

import React from 'react';

export default function DemoDataBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-2 font-mono text-[9px] tracking-[0.28em] uppercase text-[#ffbf00] border border-[#ffbf00]/35 bg-[#ffbf00]/10 px-3 py-1.5 rounded ${className}`}
      role="status"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#ffbf00] animate-pulse" />
      DEMO DATA — LIVE API UNAVAILABLE
    </div>
  );
}