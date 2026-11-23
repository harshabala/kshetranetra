'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import PeacekeepingDashboard from '@/components/PeacekeepingDashboard';
import { useApiData } from '@/hooks/useApiData';

interface Mission {
  mission_name: string;
  country: string;
  mandate_start: string;
  personnel: { troops: number; police: number; civilian: number };
  contributing_countries: string[];
  annual_budget_usd_millions: number;
  mandate_summary: string;
  challenges: string[];
  effectiveness_rating: number;
}

export default function PeacekeepingPage() {
  const { data: missions, loading, error, apiError, isDemoData } = useApiData<Mission[]>('/api/peacekeeping', []);

  const stats = useMemo(() => {
    if (!missions) return { total: 0, personnel: 0, countries: 0 };
    return {
      total: missions.length,
      personnel: missions.reduce((sum, m) => sum + m.personnel.troops + m.personnel.police + m.personnel.civilian, 0),
      countries: new Set(missions.map(m => m.country)).size,
    };
  }, [missions]);

  const topContributor = "IND"; // In a real app, this would be computed from data

  return (
    <PageWrapper title="UN PEACEKEEPING OPERATIONS" subtitle="GLOBAL STABILITY DASHBOARD // BLUE HELMET FORCE POSTURE" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-accent-twilight animate-pulse font-mono py-4 px-4 uppercase text-xs">SYNCHRONIZING_GLOBAL_MANDATES...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase text-xs">MANDATE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'TOTAL MISSIONS', value: stats.total, color: HUD.cyan },
            { label: 'GLOBAL DEPLOYMENT', value: stats.personnel.toLocaleString(), color: '#ffffff' },
            { label: 'ACTIVE THEATERS', value: stats.countries, color: '#ffffff' },
            { label: 'FORCE STATUS', value: 'ACTIVE', color: HUD.green },
          ].map((s) => (
            <div key={s.label} className="bg-canvas-card border border-accent-twilight/20 rounded-sm p-5 text-center hover:border-accent-twilight/40 transition-all">
              <div className="text-accent-twilight/40 font-mono text-[11px] tracking-caption-mono-sm uppercase">{s.label}</div>
              <div className="text-2xl font-normal mt-2 font-mono" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-canvas border border-accent-twilight/20 rounded-sm overflow-hidden">
          <div className="bg-accent-twilight/5 border-b border-accent-twilight/10 px-6 py-3 flex justify-between items-center">
            <span className="text-[11px] text-accent-twilight font-normal tracking-caption-mono-sm uppercase font-mono">Mission Deployment Matrix</span>
            <span className="text-[11px] text-accent-twilight/60 font-mono italic">DATA_SOURCE: UN_DPKO_STABILITY_NET</span>
          </div>
          <div className="p-6">
            <PeacekeepingDashboard missions={missions || []} />
          </div>
        </div>

        <div className="p-6 border border-accent-twilight/20 bg-canvas-card text-xs text-ink/60 leading-relaxed font-mono rounded-sm">
          <h4 className="text-accent-twilight font-normal uppercase mb-2 text-sm tracking-tight">Technical Note on Mandates</h4>
          <p>
            Missions are governed by Chapter VI and Chapter VII of the UN Charter. Effectiveness ratings are qualitative assessments based on mandate fulfillment, casualty avoidance, and political stability progress over a 12-month period.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
