'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import SubmarineTracker from '@/components/SubmarineTracker';
import { useApiData } from '@/hooks/useApiData';

interface Submarine {
  name: string;
  hull_number: string;
  country: string;
  class: string;
  type: 'SSN' | 'SSBN' | 'SSGN' | 'SSK';
  displacement_tons: number;
  max_depth_m: number;
  speed_kts_submerged: number;
  weapons: string[];
  reactor: string | null;
  status: 'on_patrol' | 'in_port' | 'refit' | 'training';
  home_port: string;
}

export default function SubmarinesPage() {
  const { data: submarines, loading, error, apiError, isDemoData } = useApiData<Submarine[]>('/api/submarines', []);

  const totalSubs = submarines?.length || 0;
  const nuclearPowered = useMemo(() => submarines?.filter((s) => s.reactor !== null).length || 0, [submarines]);
  const ssbnCount = useMemo(() => submarines?.filter((s) => s.type === 'SSBN').length || 0, [submarines]);
  const deepest = useMemo(() => {
    if (!submarines || submarines.length === 0) return null;
    return submarines.reduce((d, s) => s.max_depth_m > d.max_depth_m ? s : d, submarines[0]);
  }, [submarines]);

  return (
    <PageWrapper title="SUBMARINE FORCE TRACKER" subtitle="GLOBAL UNDERSEA MONITORING // CAPABILITIES & PATROL STATUS ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">ACOUSTIC_PANS_ACTIVE...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">SONAR_RETRIVAL_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-canvas-card/40 border border-accent-twilight/20 rounded-sm p-6 text-center group hover:border-accent-twilight/40 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">TOTAL_SUBMARINES</div>
            <div className="text-accent-twilight text-4xl font-normal font-mono">{totalSubs}</div>
          </div>

          <div className="bg-canvas-card/40 border border-hostile/20 rounded-sm p-6 text-center group hover:border-hostile/40 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">NUCLEAR_POWERED_UNITS</div>
            <div className="text-hostile text-4xl font-normal font-mono animate-pulse">{nuclearPowered}</div>
          </div>

          <div className="bg-canvas-card/40 border border-accent-sunset/20 rounded-sm p-6 text-center group hover:border-white/25 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">STRATEGIC_SSBN_FLEET</div>
            <div className="text-accent-sunset text-4xl font-normal font-mono">{ssbnCount}</div>
          </div>

          <div className="bg-canvas-card/40 border border-accent-breeze/20 rounded-sm p-6 text-center group hover:border-accent-breeze/40 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">MAX_DEPTH_UNIT</div>
            <div className="text-ink text-xs font-normal font-mono truncate px-2">{deepest?.name || 'N/A'}</div>
            <div className="text-body-mid text-[10px] mt-1 font-mono font-normal uppercase tracking-tighter italic">{deepest?.max_depth_m || '0'}M RECORD</div>
          </div>
        </div>

        <div className="bg-canvas border border-accent-twilight/10 rounded-sm overflow-hidden">
          <SubmarineTracker submarines={submarines || []} />
        </div>
      </div>
    </PageWrapper>
  );
}
