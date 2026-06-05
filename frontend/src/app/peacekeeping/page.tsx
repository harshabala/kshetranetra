'use client';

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
      {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-4 px-4 uppercase text-xs">SYNCHRONIZING_GLOBAL_MANDATES...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase text-xs">MANDATE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'TOTAL MISSIONS', value: stats.total, color: '#00e5ff' },
            { label: 'GLOBAL DEPLOYMENT', value: stats.personnel.toLocaleString(), color: '#ffffff' },
            { label: 'ACTIVE THEATERS', value: stats.countries, color: '#ffffff' },
            { label: 'FORCE STATUS', value: 'ACTIVE', color: '#00ff41' },
          ].map((s) => (
            <div key={s.label} className="bg-[#111] border border-[#00e5ff]/20 rounded-lg p-5 text-center shadow-lg hover:border-[#00e5ff]/40 transition-all">
              <div className="text-[#00e5ff]/40 font-mono text-[9px] tracking-[0.2em] uppercase">{s.label}</div>
              <div className="text-2xl font-bold mt-2 font-mono" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-[#0a0a0a] border border-[#00e5ff]/20 rounded-xl overflow-hidden shadow-2xl">
          <div className="bg-[#00e5ff]/5 border-b border-[#00e5ff]/10 px-6 py-3 flex justify-between items-center">
            <span className="text-[10px] text-[#00e5ff] font-bold tracking-widest uppercase font-mono">Mission Deployment Matrix</span>
            <span className="text-[9px] text-[#00e5ff]/60 font-mono italic">DATA_SOURCE: UN_DPKO_STABILITY_NET</span>
          </div>
          <div className="p-6">
            <PeacekeepingDashboard missions={missions || []} />
          </div>
        </div>

        <div className="p-6 border border-[#00e5ff]/20 bg-[#111] text-xs text-white/60 leading-relaxed font-mono rounded-lg">
          <h4 className="text-[#00e5ff] font-bold uppercase mb-2 text-sm tracking-tight">Technical Note on Mandates</h4>
          <p>
            Missions are governed by Chapter VI and Chapter VII of the UN Charter. Effectiveness ratings are qualitative assessments based on mandate fulfillment, casualty avoidance, and political stability progress over a 12-month period.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
