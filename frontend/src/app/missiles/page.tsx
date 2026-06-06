'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import MissileTracker from '@/components/MissileTracker';
import { useApiData } from '@/hooks/useApiData';

interface Missile {
  name: string;
  country: string;
  type: 'ICBM' | 'IRBM' | 'MRBM' | 'SRBM' | 'SLBM' | 'cruise' | 'hypersonic';
  range_km: number;
  payload_kg: number;
  guidance: string;
  speed: string;
  nuclear_capable: boolean;
  status: 'deployed' | 'testing' | 'development';
  description: string;
}

export default function MissilesPage() {
  const { data: missiles, loading, error, apiError, isDemoData } = useApiData<Missile[]>('/api/missiles', []);

  const stats = useMemo(() => {
    if (!missiles) return { total: 0, icbm: 0, hypersonic: 0, nuclear: 0 };
    return {
      total: missiles.length,
      icbm: missiles.filter(m => m.type === 'ICBM').length,
      hypersonic: missiles.filter(m => m.type === 'hypersonic').length,
      nuclear: missiles.filter(m => m.nuclear_capable).length,
    };
  }, [missiles]);

  return (
    <PageWrapper title="GLOBAL MISSILE INVENTORY" subtitle="STRATEGIC & TACTICAL MISSILE SYSTEMS WORLDWIDE TRACKING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-hud-green animate-pulse font-mono py-4 px-4 uppercase text-xs">SCANNING_STRATEGIC_ARSENALS...</div>}
      {error && <div className="text-hud-red font-mono py-4 px-4 uppercase text-xs">MISSILE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'TOTAL TRACKED', value: stats.total, color: HUD.green },
            { label: 'ICBMs', value: stats.icbm, color: HUD.red },
            { label: 'HYPERSONIC', value: stats.hypersonic, color: '#ff6b9d' },
            { label: 'NUCLEAR CAPABLE', value: `${stats.nuclear} ☢`, color: HUD.amber },
          ].map((s) => (
            <div key={s.label} className="bg-[#111] border border-white/10 rounded-lg p-5 text-center shadow-lg hover:border-white/20 transition-all">
              <div className="text-gray-500 font-mono text-[9px] tracking-[0.2em] uppercase">{s.label}</div>
              <div className="text-2xl font-bold mt-2" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <MissileTracker missiles={missiles || []} />
      </div>
    </PageWrapper>
  );
}
