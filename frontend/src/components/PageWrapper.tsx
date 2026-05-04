'use client';
import React from 'react';

interface PageWrapperProps {
  title: string;
  subtitle?: string;
  loading?: boolean;
  error?: string | null;
  children: React.ReactNode;
  stats?: Array<{ label: string; value: string | number; color?: string }>;
}

export default function PageWrapper({ title, subtitle, loading, error, children, stats }: PageWrapperProps) {
  return (
    <div className="min-h-screen bg-[#0d0f15] text-[#ddd5c0] p-6 md:p-8">
      {/* Header */}
      <div className="mb-8 pb-4 border-b border-[rgba(201,152,58,0.18)]">
        {/* small classification kicker above title */}
        <div className="font-mono text-[9px] tracking-[0.32em] text-[#c9983a] uppercase mb-2">
          KSHETRA·NETRA // INTELLIGENCE SYSTEM
        </div>
        <h1 className="font-serif italic text-[44px] font-semibold leading-[1.0] text-[#f0e6cc]">
          {title}
        </h1>
        {subtitle && (
          <p className="font-sans font-medium text-[14px] tracking-[0.14em] uppercase text-[#6a788c] mt-2">
            {subtitle}
          </p>
        )}
      </div>

      {/* Stats Bar - amber left-rule cards */}
      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="border border-[rgba(55,68,100,0.40)] border-l-[3px] border-l-[#c9983a] bg-[#0e1220] px-4 py-3">
              <div className="font-mono text-[8px] tracking-[0.28em] uppercase text-[#6a788c] mb-1">{stat.label}</div>
              <div className={`font-mono text-[20px] font-bold ${stat.color || 'text-[#c9983a]'}`}>{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.28em] uppercase text-[#c9983a]">
            <div className="w-1.5 h-1.5 bg-[#c9983a] rounded-full animate-pulse" />
            RETRIEVING CLASSIFIED DATA...
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="border border-[#b84444]/30 border-l-[3px] border-l-[#b84444] bg-[#b84444]/5 px-5 py-4 mb-6">
          <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#b84444] font-bold">DATA RETRIEVAL FAILURE</div>
          <div className="font-mono text-[11px] text-[#6a788c] mt-1">{error}</div>
          <div className="font-mono text-[9px] text-[#38435a] mt-1 tracking-[0.15em]">USING CACHED / FALLBACK DATA IF AVAILABLE</div>
        </div>
      )}

      {!loading && children}
    </div>
  );
}
