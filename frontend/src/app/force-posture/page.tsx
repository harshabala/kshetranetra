'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { ForceCompositionChart, ForceData } from '@/components/ForceCompositionChart';
import { useApiData } from '@/hooks/useApiData';

interface ForceSummaryItem {
  country_code: string;
  army?: any;
  naval?: any;
  air?: any;
}

export default function ForcePosturePage() {
  const { data: rawSummary, loading, error, apiError, isDemoData } = useApiData<ForceSummaryItem[]>('/api/forces/summary', []);

  const chartData: ForceData[] = useMemo(() => {
    if (!rawSummary) return [];
    return rawSummary.map(item => ({
      country_code: item.country_code,
      army: item.army?.active_personnel || 0,
      navy: (item.naval?.total_vessels || 0) * 1000, // Est. personnel
      air_force: (item.air?.total_aircraft || 0) * 200, // Est. personnel
      special_forces: 15000, // Placeholder
      reserves: item.army?.reserve_personnel || 0
    }));
  }, [rawSummary]);

  // Original BASES data kept as fallback for the "Nodes" section
  const BASES = [
    { name: 'Camp Humphreys', country: 'USA', host_country: 'KOR', type: 'army', personnel: 26000, key_assets: ['2nd Infantry Division', 'THAAD battery', 'AH-64 Apache'], lat: 36.96, lng: 127.03 },
    { name: 'Yokosuka Naval Base', country: 'USA', host_country: 'JPN', type: 'naval', personnel: 11000, key_assets: ['USS Ronald Reagan CSG', '7th Fleet HQ', 'Aegis destroyers'], lat: 35.29, lng: 139.67 },
    { name: 'Kadena Air Base', country: 'USA', host_country: 'JPN', type: 'air', personnel: 18000, key_assets: ['F-15C/D Eagles', 'KC-135 tankers', 'E-3 AWACS', 'MQ-9 Reaper'], lat: 26.35, lng: 127.77 },
    { name: 'Diego Garcia', country: 'USA', host_country: 'IOT', type: 'joint', personnel: 3000, key_assets: ['B-2 Spirit bombers', 'Prepositioned ships', 'SIGINT station'], lat: -7.32, lng: 72.42 },
    { name: 'Ramstein Air Base', country: 'USA', host_country: 'DEU', type: 'air', personnel: 9000, key_assets: ['USAFE HQ', 'C-17 Globemaster', 'C-130J Hercules', 'Ukraine aid coordination'], lat: 49.44, lng: 7.60 },
  ];

  return (
    <PageWrapper title="GLOBAL FORCE POSTURE" subtitle="STRATEGIC DISPOSITION // MILITARY COMPOSITION & READINESS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4 uppercase">SYNCHRONIZING_GLOBAL_ORBAT...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase">INTEL_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-12 pb-20">
        
        {/* Force Composition Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-normal text-ink tracking-caption-mono-sm uppercase">Force Composition</h2>
            <div className="h-[1px] flex-1 bg-white/10"></div>
          </div>
          <ForceCompositionChart forces={chartData} />
        </section>

        {/* Forward Deployment Section (Keeping original flavor) */}
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-normal text-ink tracking-caption-mono-sm uppercase">Forward Deployment Nodes</h2>
            <div className="h-[1px] flex-1 bg-white/10"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BASES.map(base => (
              <div key={base.name} className="bg-canvas-card border border-hairline p-4 rounded-sm">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-accent-twilight font-normal text-sm">{base.name}</span>
                  <span className="text-[11px] bg-canvas-soft text-ink px-2 py-0.5 rounded-full uppercase">{base.type}</span>
                </div>
                <div className="text-[11px] text-body-mid uppercase mb-3">
                  {base.country} force in {base.host_country} // {base.personnel.toLocaleString()} Personnel
                </div>
                <div className="flex flex-wrap gap-2">
                  {base.key_assets.slice(0, 3).map(asset => (
                    <span key={asset} className="text-[11px] bg-white/5 border border-hairline px-2 py-0.5 text-ink/60">
                      {asset}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
