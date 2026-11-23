'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { GlobalBasesPanel } from '@/components/GlobalBasesPanel';
import { useApiData } from '@/hooks/useApiData';

interface GlobalBase {
  name: string;
  country_code: string;
  lat: number;
  lng: number;
  type: string;
  branch: string;
  units_stationed: string[];
  aircraft_capacity: number | null;
  ship_capacity: number | null;
  personnel: number;
  status: string;
  strategic_role: string;
  runway_length_m: number | null;
}

export default function BasesPage() {
  const { data: globalBases, loading, error, apiError, isDemoData } = useApiData<GlobalBase[]>('/api/global-bases', []);

  const bases = globalBases || [];
  const totalPersonnel = bases.reduce((a, b) => a + (b.personnel || 0), 0);
  const expandingCount = bases.filter(b => b.status === 'expanding').length;

  return (
    <PageWrapper title="GLOBAL MILITARY BASES" subtitle="INSTALLATION REGISTRY // FORWARD-DEPLOYMENT HUBS & ASSET TRACKING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4 uppercase">RETRIEVING_INSTALLATION_ORBAT...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase">INTEL_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex gap-8 bg-canvas-soft p-6 border border-hairline rounded-sm">
           <div className="flex flex-col">
              <span className="text-[11px] text-body-mid uppercase font-normal mb-1">Total Force Presence</span>
              <span className="text-2xl font-normal text-accent-breeze italic tracking-tighter">{(totalPersonnel / 1000).toFixed(1)}K</span>
           </div>
           <div className="flex flex-col">
              <span className="text-[11px] text-body-mid uppercase font-normal mb-1">Active Expansions</span>
              <span className="text-2xl font-normal text-ink italic tracking-tighter">{expandingCount} SITES</span>
           </div>
           <div className="flex flex-col">
              <span className="text-[11px] text-body-mid uppercase font-normal mb-1">Site Count</span>
              <span className="text-2xl font-normal text-ink italic tracking-tighter">{bases.length}</span>
           </div>
        </div>

        <div className="h-[calc(100vh-280px)] min-h-[500px]">
           <GlobalBasesPanel bases={bases as any} />
        </div>
      </div>
    </PageWrapper>
  );
}
