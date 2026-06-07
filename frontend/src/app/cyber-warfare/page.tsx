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

export default function CyberWarfarePage() {
  const { data: incidents, loading: loadingIncidents } = useApiData<CyberIncident[]>('/api/cyber/incidents', []);
  const { data: capabilities, loading: loadingCaps } = useApiData<any[]>('/api/cyber', []);

  const stats = [
    { label: 'ACTIVE THREATS', value: (incidents || []).length.toString(), color: HUD.red },
    { label: 'CRITICAL SEVERITY', value: (incidents || []).filter(i => i.severity === 'Critical').length.toString(), color: HUD.amber },
    { label: 'TOP ACTOR', value: (incidents || []).reduce((acc: any, i) => {
        const actor = i.actor.split(' (')[0] || 'UNK';
        acc[actor] = (acc[actor] || 0) + 1;
        return acc;
      }, {} as any) instanceof Object ? Object.entries((incidents || []).reduce((acc: any, i) => {
        const actor = i.actor.split(' (')[0] || 'UNK';
        acc[actor] = (acc[actor] || 0) + 1;
        return acc;
      }, {})).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'NONE' : 'NONE', color: HUD.cyan },
    { label: 'SYSTEM HEALTH', value: '92%', color: HUD.green },
  ];

  return (
    <PageWrapper title="CYBER WARFARE OPERATIONS" subtitle="OFFENSIVE & DEFENSIVE OPERATION PLANNING">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {(loadingIncidents || loadingCaps) && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[10px]">SYNCING_WARFARE_MATRIX...</div>}
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 tracking-caption-mono-sm font-mono">
          {stats.map((s) => (
            <div key={s.label} className="bg-canvas-soft/40 p-6 border border-hairline text-center">
              <div className="text-[10px] text-body-mid uppercase mb-2 leading-none">{s.label}</div>
              <div className="text-2xl font-normal italic" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 bg-canvas-soft/40 border border-hairline">
           <h2 className="text-ink text-lg font-normal mb-6 uppercase tracking-caption-mono-sm border-l-2 border-kn-hostile pl-4">Network Threat Matrix</h2>
           <CyberAttackMap />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="hud-panel p-6 border border-kn-info/20">
              <h3 className="text-kn-info text-sm font-normal mb-4 uppercase tracking-caption-mono-sm">Offensive Vectors</h3>
              <ul className="space-y-3 text-xs font-mono text-body">
                 <li className="flex justify-between border-b border-hairline pb-2"><span>SCADA Vulnerability Scan</span> <span className="text-ink">READY</span></li>
                 <li className="flex justify-between border-b border-hairline pb-2"><span>Zero-Day Deployment</span> <span className="text-kn-warning">AUTHORIZED</span></li>
                 <li className="flex justify-between border-b border-hairline pb-2"><span>DDoS Swarm Control</span> <span className="text-body-mid">INACTIVE</span></li>
              </ul>
           </div>
           <div className="hud-panel p-6 border border-kn-friendly/20">
              <h3 className="text-kn-friendly text-sm font-normal mb-4 uppercase tracking-caption-mono-sm">Defensive Protocols</h3>
              <ul className="space-y-3 text-xs font-mono text-body">
                 <li className="flex justify-between border-b border-hairline pb-2"><span>Air-Gap integrity</span> <span className="text-ink">NOMINAL</span></li>
                 <li className="flex justify-between border-b border-hairline pb-2"><span>Encrypted Redundancy</span> <span className="text-ink">ACTIVE</span></li>
                 <li className="flex justify-between border-b border-hairline pb-2"><span>Firewall Burst Mode</span> <span className="text-body-mid">STANDBY</span></li>
              </ul>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
