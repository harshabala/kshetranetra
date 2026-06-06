'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Treaty {
  id: string;
  name: string;
  type: string;
  signatories: number;
  last_major_breach: string;
  integrity_score: number;
  key_nodes: string[];
}

const TYPE_COLOR: Record<string, string> = {
  Nuclear: '#ff4040',
  Space: HUD.cyan,
  CBRN: '#ff9800',
  Humanitarian: HUD.green,
  Maritime: '#00bfff',
};

export default function TreatiesDetailPage() {
  const { data: treaties, loading, error, apiError, isDemoData } = useApiData<Treaty[]>('/api/treaties', []);

  return (
    <PageWrapper title="INTERNATIONAL TREATIES" subtitle="TREATY INTEGRITY INDEX // BREACH MONITORING // SIGNATORY COMPLIANCE STATUS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-cyan-400 animate-pulse font-mono text-[10px] uppercase py-2">SCANNING_TREATY_ARCHITECTURE...</div>}
        {error && <div className="text-red-500 font-mono text-[10px] uppercase py-2">TREATY_FEED_DOWN: {error}</div>}

        {/* Summary Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border border-white/5 bg-black/40 p-5 text-center">
            <div className="text-[8px] text-white/20 uppercase font-black tracking-widest mb-2">ACTIVE TREATIES</div>
            <div className="text-3xl font-black italic text-white">{(treaties || []).length}</div>
          </div>
          <div className="border border-white/5 bg-black/40 p-5 text-center">
            <div className="text-[8px] text-white/20 uppercase font-black tracking-widest mb-2">CRITICAL INTEGRITY</div>
            <div className="text-3xl font-black italic text-red-500">
              {(treaties || []).filter(t => t.integrity_score < 0.5).length}
            </div>
          </div>
          <div className="border border-white/5 bg-black/40 p-5 text-center">
            <div className="text-[8px] text-white/20 uppercase font-black tracking-widest mb-2">AVG INTEGRITY</div>
            <div className="text-3xl font-black italic text-yellow-400">
              {treaties?.length ? Math.round((treaties.reduce((s, t) => s + t.integrity_score, 0) / treaties.length) * 100) : 0}%
            </div>
          </div>
          <div className="border border-white/5 bg-black/40 p-5 text-center">
            <div className="text-[8px] text-white/20 uppercase font-black tracking-widest mb-2">TOTAL SIGNATORIES</div>
            <div className="text-3xl font-black italic text-white">
              {(treaties || []).reduce((s, t) => s + t.signatories, 0)}
            </div>
          </div>
        </div>

        {/* Treaty Cards */}
        <div className="space-y-4">
          {(treaties || []).sort((a, b) => a.integrity_score - b.integrity_score).map(treaty => {
            const color = TYPE_COLOR[treaty.type] || '#a0a0a0';
            const intPct = Math.round(treaty.integrity_score * 100);
            const intLabel = intPct >= 75 ? 'STABLE' : intPct >= 50 ? 'DEGRADED' : 'CRITICAL';
            const intColor = intPct >= 75 ? HUD.green : intPct >= 50 ? '#ff9800' : HUD.red;

            return (
              <div key={treaty.id} className="border border-white/5 hover:border-white/15 p-6 transition-all group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: color, opacity: 0.6 }} />

                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
                  <div className="md:col-span-2">
                    <div className="flex items-start gap-3">
                      <span className="text-[8px] font-black uppercase px-1.5 py-1 border shrink-0 mt-0.5" style={{ color, borderColor: color + '40' }}>
                        {treaty.type}
                      </span>
                      <h3 className="text-lg font-black text-white italic group-hover:text-white/80 transition-colors">
                        {treaty.name}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {treaty.key_nodes.map((n, ni) => (
                        <span key={ni} className="text-[8px] text-white/40 font-mono bg-white/5 px-2 py-0.5">{n}</span>
                      ))}
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="text-[8px] text-white/20 uppercase font-black">Signatories</div>
                    <div className="text-2xl font-black text-white mt-1">{treaty.signatories}</div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[8px] font-mono text-white/30">
                      <span>INTEGRITY</span>
                      <span className="font-black" style={{ color: intColor }}>{intPct}% — {intLabel}</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/5 overflow-hidden">
                      <div className="h-full transition-all" style={{ width: `${intPct}%`, backgroundColor: intColor + '60' }} />
                    </div>
                  </div>

                  <div>
                    <div className="text-[8px] text-white/20 uppercase font-black mb-1">Last Major Breach</div>
                    <div className="text-[9px] text-red-400/60 italic">{treaty.last_major_breach}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PageWrapper>
  );
}
