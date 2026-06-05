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
        {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs px-1">ACOUSTIC_PANS_ACTIVE...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs px-1">SONAR_RETRIVAL_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-[#001a33]/40 border border-[#00e5ff]/20 rounded-xl p-6 text-center group hover:border-[#00e5ff]/40 transition-all shadow-[0_0_20px_-5px_rgba(0,229,255,0.1)]">
            <div className="text-[10px] text-[#555] font-black uppercase tracking-widest mb-2 font-mono">TOTAL_SUBMARINES</div>
            <div className="text-[#00e5ff] text-4xl font-black font-mono">{totalSubs}</div>
          </div>

          <div className="bg-[#001a33]/40 border border-[#ff0040]/20 rounded-xl p-6 text-center group hover:border-[#ff0040]/40 transition-all shadow-[0_0_20px_-5px_rgba(255,0,64,0.1)]">
            <div className="text-[10px] text-[#555] font-black uppercase tracking-widest mb-2 font-mono">NUCLEAR_POWERED_UNITS</div>
            <div className="text-[#ff0040] text-4xl font-black font-mono animate-pulse">{nuclearPowered}</div>
          </div>

          <div className="bg-[#001a33]/40 border border-[#ffbf00]/20 rounded-xl p-6 text-center group hover:border-[#ffbf00]/40 transition-all shadow-[0_0_20px_-5px_rgba(255,191,0,0.1)]">
            <div className="text-[10px] text-[#555] font-black uppercase tracking-widest mb-2 font-mono">STRATEGIC_SSBN_FLEET</div>
            <div className="text-[#ffbf00] text-4xl font-black font-mono">{ssbnCount}</div>
          </div>

          <div className="bg-[#001a33]/40 border border-[#00ff41]/20 rounded-xl p-6 text-center group hover:border-[#00ff41]/40 transition-all shadow-[0_0_20px_-5px_rgba(0,255,65,0.1)]">
            <div className="text-[10px] text-[#555] font-black uppercase tracking-widest mb-2 font-mono">MAX_DEPTH_UNIT</div>
            <div className="text-[#00ff41] text-xs font-black font-mono truncate px-2">{deepest?.name || 'N/A'}</div>
            <div className="text-[#888] text-[10px] mt-1 font-mono font-bold uppercase tracking-tighter italic">{deepest?.max_depth_m || '0'}M RECORD</div>
          </div>
        </div>

        <div className="bg-[#000d1a] border border-[#00e5ff]/10 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,229,255,0.1)]">
          <SubmarineTracker submarines={submarines || []} />
        </div>
      </div>
    </PageWrapper>
  );
}
