'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  system_status: 'All systems operational',
  last_sync: new Date().toISOString(),
  llm_provider: 'litellm',
};

export default function AdminPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData('/api/admin', FALLBACK_DATA);

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono text-white">
      <h1 className="text-2xl font-bold text-[#00ff41] tracking-widest uppercase mb-8">
        ADMIN CONSOLE
      </h1>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">System Status</h2>
          <p className="text-xs text-white/50">{data?.system_status ?? FALLBACK_DATA.system_status}</p>
        </div>
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">Data Ingestion</h2>
          <p className="text-xs text-white/50">Last sync: {data?.last_sync ?? FALLBACK_DATA.last_sync}</p>
        </div>
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">LLM Configuration</h2>
          <p className="text-xs text-white/50">Provider: {data?.llm_provider ?? FALLBACK_DATA.llm_provider}</p>
        </div>
      </div>
    </div>
  );
}
