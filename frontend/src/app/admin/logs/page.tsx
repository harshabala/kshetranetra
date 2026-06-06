'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  counts: { errors: 2, warnings: 14, info: 481 },
  entries: [
    { timestamp: '2026-03-25 14:22:01', level: 'INFO', message: 'Initializing global scenario mapping...' },
    { timestamp: '2026-03-25 14:22:04', level: 'INFO', message: 'Connection established to PostGIS node alpha.' },
    { timestamp: '2026-03-25 14:22:12', level: 'WARN', message: 'Latency spike detected in LLM provider (Ollama). Retrying...' },
    { timestamp: '2026-03-25 14:22:15', level: 'ERROR', message: 'Failed to retrieve SIGINT overlay for theater 04. Access Denied.' },
    { timestamp: '2026-03-25 14:22:18', level: 'INFO', message: 'User "Alpha-1" initiated a manual override on escalation levels.' },
  ],
};

const LEVEL_COLORS: Record<string, string> = { INFO: HUD.green, WARN: HUD.amber, ERROR: HUD.red };

export default function AdminLogs() {
  const { data, loading, error, apiError, isDemoData } = useApiData('/api/admin/logs', FALLBACK_DATA);
  const logData = data ?? FALLBACK_DATA;

  return (
    <PageWrapper title="SYSTEM LOGS" subtitle="KERNEL AUDIT & EVENT STREAM" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-4 pb-20">
        {loading && <div className="text-hud-green animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-hud-red font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
        <div className="flex justify-between items-center mb-6">
           <div className="flex gap-4">
              <span className="text-[10px] text-hud-red font-black uppercase border border-hud-red/30 px-2 py-0.5">Errors ({logData.counts.errors})</span>
              <span className="text-[10px] text-hud-amber font-black uppercase border border-hud-amber/30 px-2 py-0.5">Warnings ({logData.counts.warnings})</span>
              <span className="text-[10px] text-hud-cyan font-black uppercase border border-hud-cyan/30 px-2 py-0.5">Info ({logData.counts.info})</span>
           </div>
           <button className="text-[10px] text-white/40 hover:text-white font-mono uppercase font-black underline">Clear All</button>
        </div>

        <div className="bg-[#050505] border border-white/5 p-4 font-mono text-[10px] leading-relaxed space-y-1">
           {logData.entries.map((entry: { timestamp: string; level: string; message: string }, i: number) => (
             <div key={i} className="text-gray-600">
               <span style={{ color: LEVEL_COLORS[entry.level] || HUD.green }}>[{entry.timestamp}]</span>{' '}
               <span style={{ color: entry.level === 'INFO' ? 'rgba(255,255,255,0.6)' : LEVEL_COLORS[entry.level] }}>{entry.level}:</span>{' '}
               {entry.message}
             </div>
           ))}
           <div className="text-gray-800">[...] TERMINAL STREAM CONTINUES</div>
        </div>
      </div>
    </PageWrapper>
  );
}
