'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  stats: [
    { label: 'Active Sessions', val: '42', color: HUD.green },
    { label: 'CPU Load', val: '12%', color: HUD.cyan },
    { label: 'DB Latency', val: '4ms', color: HUD.amber }
  ],
  activity: [
    { msg: 'User admin updated defcon levels', time: '2m ago' },
    { msg: 'Scenario "Taiwan Strait" finalized', time: '14m ago' },
    { msg: 'API Key "Prod-Reader" generated', time: '1h ago' }
  ]
};

export default function AdminDashboard() {
  const { data, loading, error, apiError, isDemoData } = useApiData('/api/admin/dashboard', FALLBACK_DATA);

  return (
    <PageWrapper title="ADMIN CENTRAL" subtitle="SYSTEM OPERATIONS & SIMULATION GOVERNANCE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(data?.stats ?? FALLBACK_DATA.stats).map(s => (
            <div key={s.label} className="hud-panel p-6 border border-hairline bg-canvas-soft/40">
               <div className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">{s.label}</div>
               <div className="text-3xl font-normal font-mono tracking-tighter" style={{ color: s.color }}>{s.val}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="hud-panel p-8 border border-hairline bg-canvas-soft/40 space-y-6">
              <h3 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm font-mono border-b border-hairline pb-4">Simulation Control</h3>
              <div className="space-y-4">
                 <button className="w-full py-3 bg-hostile/10 border border-hostile/30 text-hostile text-xs font-normal uppercase tracking-caption-mono-sm hover:bg-hostile/20 transition-all font-mono">Emergency Kill Switch</button>
                 <button className="w-full py-3 bg-white/5 border border-hairline text-ink text-xs font-normal uppercase tracking-caption-mono-sm hover:bg-white/10 transition-all font-mono">Reset Scenario State</button>
                 <button className="w-full py-3 bg-white/5 border border-hairline text-ink text-xs font-normal uppercase tracking-caption-mono-sm hover:bg-white/10 transition-all font-mono">Prune Inactive Logs</button>
              </div>
           </div>
           
           <div className="hud-panel p-8 border border-hairline bg-canvas-soft/40 space-y-6">
              <h3 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm font-mono border-b border-hairline pb-4">Recent Activity</h3>
              <div className="space-y-3">
                 {(data?.activity ?? FALLBACK_DATA.activity).map((a, i) => (
                   <div key={i} className="flex justify-between text-[11px] font-mono border-b border-hairline pb-2">
                      <span className="text-body">{a.msg}</span>
                      <span className="text-ink/20 italic">{a.time}</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
