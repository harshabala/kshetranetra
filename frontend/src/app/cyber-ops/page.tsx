'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import CyberAttackMap from '@/components/CyberAttackMap';
import { useApiData } from '@/hooks/useApiData';

interface CyberIncident {
  id: string;
  target: string;
  actor: string;
  severity: string;
  status: string;
  type: string;
  timestamp: string;
}

export default function CyberOpsPage() {
  const { data: incidents, loading, error, apiError, isDemoData } = useApiData<CyberIncident[]>('/api/cyber/incidents', []);

  const stats = [
    { label: 'ACTIVE THREATS', value: (incidents || []).length.toString(), color: HUD.red },
    { label: 'CRITICAL SEVERITY', value: (incidents || []).filter(i => i.severity === 'Critical').length.toString(), color: '#ff8800' },
    { label: 'TOP THREAT ACTOR', value: (incidents || []).reduce((acc: any, i) => {
        const actor = i.actor.split(' (')[1]?.replace(')', '') || 'UNK';
        acc[actor] = (acc[actor] || 0) + 1;
        return acc;
      }, {} as any) instanceof Object ? Object.entries((incidents || []).reduce((acc: any, i) => {
        const actor = i.actor.split(' (')[1]?.replace(')', '') || 'UNK';
        acc[actor] = (acc[actor] || 0) + 1;
        return acc;
      }, {})).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'NONE' : 'NONE', color: HUD.amber },
    { label: 'GLOBAL DEFCON', value: (incidents || []).some(i => i.severity === 'Critical') ? 'ELEVATED' : 'NORMAL', color: HUD.red },
  ];

  return (
    <PageWrapper title="CYBER OPERATIONS CENTER" subtitle="REAL-TIME CYBER THREAT INTELLIGENCE & STATE-SPONSORED ATTACK TRACKING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-hostile animate-pulse font-mono py-2 uppercase text-[10px]">INITIALIZING_SIGINT_UPLINK...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[10px]">UPLINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-canvas-soft/40 border border-hostile/10 p-5 text-center font-mono">
              <div className="text-[10px] text-body-mid uppercase tracking-caption-mono-sm mb-1">{s.label}</div>
              <div className="text-xl font-normal" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-canvas-soft/40 border border-hostile/10 rounded-sm overflow-hidden">
          <div className="bg-hostile/5 border-b border-hostile/10 px-6 py-2 flex justify-between items-center">
            <span className="text-[9px] text-hostile font-normal tracking-caption-mono-sm uppercase font-mono">Real-Time Threat Matrix</span>
            <span className="text-[9px] text-hostile/40 font-mono italic">VISUAL_OVERLAY: ACTIVE</span>
          </div>
          <div className="p-6">
            <CyberAttackMap />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8 font-mono">
          <div className="p-4 border border-hairline bg-canvas-soft/40">
            <h3 className="text-xs font-normal text-ink uppercase mb-4 tracking-caption-mono-sm">Active Incident Log</h3>
            <div className="space-y-3">
              {(incidents || []).map((inc) => (
                <div key={inc.id} className="flex justify-between items-center border-b border-hairline pb-2">
                  <div>
                    <div className="text-[11px] text-ink font-normal">{inc.target}</div>
                    <div className="text-[9px] text-body-mid">{inc.type}</div>
                  </div>
                  <div className="text-right">
                    <div className={`text-[10px] font-normal ${inc.severity === 'Critical' ? 'text-hostile' : 'text-accent-sunset'}`}>{inc.severity.toUpperCase()}</div>
                    <div className="text-[9px] text-ink/20 italic">{new Date(inc.timestamp).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
              {(!incidents || incidents.length === 0) && <div className="text-ink/20 italic text-[10px]">No active incidents detected.</div>}
            </div>
          </div>
          <div className="p-4 border border-hairline bg-canvas-soft/40">
            <h3 className="text-xs font-normal text-ink uppercase mb-4 tracking-caption-mono-sm">Attribution Analysis</h3>
            <p className="text-[10px] text-body-mid leading-relaxed italic normal-case">
              Attribution is based on TTP (Tactics, Techniques, and Procedures) mapping and C2 infrastructure analysis. High-confidence links to state-sponsored entities are flagged for immediate theater response.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
