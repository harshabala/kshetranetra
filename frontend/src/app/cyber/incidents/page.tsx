'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface CyberIncident {
  id: string;
  target: string;
  actor: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  status: string;
  type: string;
  timestamp: string;
}

export default function CyberIncidentsPage() {
  const { data: incidents, loading, error, apiError, isDemoData } = useApiData<CyberIncident[]>('/api/cyber/incidents', []);

  return (
    <PageWrapper title="OPERATIONAL CYBER INCIDENTS" subtitle="ACTIVE EXPLOIT TRACKING // ATTRIBUTION ANALYSIS // PAYLOAD CLASSIFICATION" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">DECRYPTING_ATTRIBUTION_METRICS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">CYBER_UPLINK_FAILURE: {error}</div>}

        <div className="space-y-4">
          {(incidents || []).map((inc, i) => (
            <div key={i} className={`hud-panel p-4 border-l-4 flex flex-col md:flex-row justify-between items-center gap-6 hover:bg-white/5 transition-all group ${
              inc.severity === 'Critical' ? 'border-l-red-500' : inc.severity === 'High' ? 'border-l-orange-500' : 'border-l-cyan-400'
            }`}>
              <div className="flex items-center gap-6 flex-1">
                <div className="font-mono text-[10px] text-white/30 rotate-180 [writing-mode:vertical-lr]">{inc.id}</div>
                <div className="space-y-1">
                  <div className="text-sm font-black text-white italic tracking-tighter uppercase group-hover:text-[#00ff41] transition-colors">{inc.target}</div>
                  <div className="text-[10px] text-white/40 font-mono uppercase">
                     {inc.type} // <span className="text-[#ffbf00]">Actor: {inc.actor}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-12 text-right">
                 <div className="hidden md:block">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Status</div>
                    <div className="text-[10px] font-black text-[#00ff41] uppercase">{inc.status}</div>
                 </div>
                 <div className="hidden md:block">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Detected At</div>
                    <div className="text-[10px] font-mono text-white/60">
                       {new Date(inc.timestamp).toLocaleString()}
                    </div>
                 </div>
                 <div className="w-24">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Severity</div>
                    <div className={`text-[10px] font-black uppercase ${
                      inc.severity === 'Critical' ? 'text-red-500' : inc.severity === 'High' ? 'text-orange-500' : 'text-cyan-400'
                    }`}>
                       {inc.severity}
                    </div>
                 </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-red-500/5 border border-red-500/20 p-6 rounded-lg flex gap-6 items-center">
            <div className="w-12 h-12 border-2 border-red-500/20 flex items-center justify-center shrink-0">
                <div className="w-6 h-6 bg-red-500 animate-pulse rounded-full opacity-20" />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] mb-1">Strategic Cyber Vulnerability</h4>
              <p className="text-[10px] text-red-500/70 leading-relaxed italic">
                Cross-domain persistence remains the primary threat vector. Attribution lag exceeding 72 hours significantly limits kinetic response options and diplomatic pressure. Ensure all air-gapped systems remain physically isolated from primary WAN backbones.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
