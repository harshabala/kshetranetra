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
    <div className="min-h-screen bg-[#0a0a0a] text-gray-200 p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-mono font-bold text-[#00ff41] tracking-wider uppercase">
          {title}
        </h1>
        {subtitle && <p className="text-gray-500 font-mono text-sm mt-1">{subtitle}</p>}
      </div>

      {/* Stats Bar */}
      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {stats.map((stat, i) => (
            <div key={i} className="border border-white/10 rounded px-4 py-3 bg-white/5">
              <div className="text-xs font-mono text-gray-500 uppercase">{stat.label}</div>
              <div className={`text-xl font-mono font-bold ${stat.color || 'text-[#00e5ff]'}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-[#00ff41] font-mono animate-pulse">
            ▌ LOADING DATA...
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="border border-[#ff0040]/50 bg-[#ff0040]/10 rounded p-4 mb-6">
          <div className="text-[#ff0040] font-mono text-sm">⚠ ERROR: {error}</div>
          <div className="text-gray-500 font-mono text-xs mt-1">Using cached/fallback data if available.</div>
        </div>
      )}

      {/* Content */}
      {!loading && children}
    </div>
  );
}
