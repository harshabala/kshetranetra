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
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">DECRYPTING_ATTRIBUTION_METRICS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">CYBER_UPLINK_FAILURE: {error}</div>}

        <div className="space-y-4">
          {(incidents || []).map((inc, i) => (
            <div key={i} className={`hud-panel p-4 border flex flex-col md:flex-row justify-between items-center gap-6 hover:bg-canvas-soft transition-all group ${ inc.severity === 'Critical' ? 'border-hostile/40 bg-hostile/5' : inc.severity === 'High' ? 'border-accent-sunset/40 bg-accent-sunset/5' : 'border-accent-breeze/40 bg-accent-breeze/5' }`}>
              <div className="flex items-center gap-6 flex-1">
                <div className="font-mono text-[11px] text-body-mid rotate-180 [writing-mode:vertical-lr]">{inc.id}</div>
                <div className="space-y-1">
                  <div className="text-sm font-normal text-ink italic tracking-tighter uppercase group-hover:text-ink transition-colors">{inc.target}</div>
                  <div className="text-[11px] text-body-mid font-mono uppercase">
                     {inc.type} // <span className="text-accent-sunset">Actor: {inc.actor}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-12 text-right">
                 <div className="hidden md:block">
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Status</div>
                    <div className="text-[11px] font-normal text-ink uppercase">{inc.status}</div>
                 </div>
                 <div className="hidden md:block">
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Detected At</div>
                    <div className="text-[11px] font-mono text-ink/60">
                       {new Date(inc.timestamp).toLocaleString()}
                    </div>
                 </div>
                 <div className="w-24">
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Severity</div>
                    <div className={`text-[11px] font-normal uppercase ${ inc.severity === 'Critical' ? 'text-hostile' : inc.severity === 'High' ? 'text-accent-sunset' : 'text-accent-breeze' }`}>
                       {inc.severity}
                    </div>
                 </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-hostile/5 border border-hostile/20 p-6 rounded-sm flex gap-6 items-center">
            <div className="w-12 h-12 border-2 border-hostile/20 flex items-center justify-center shrink-0">
                <div className="w-6 h-6 bg-hostile animate-pulse rounded-full opacity-20" />
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm mb-1">Strategic Cyber Vulnerability</h4>
              <p className="text-[11px] text-hostile/70 leading-relaxed italic">
                Cross-domain persistence remains the primary threat vector. Attribution lag exceeding 72 hours significantly limits kinetic response options and diplomatic pressure. Ensure all air-gapped systems remain physically isolated from primary WAN backbones.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
