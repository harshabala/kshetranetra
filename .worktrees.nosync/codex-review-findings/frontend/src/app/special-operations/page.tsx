'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import SpecOpsDeployment from '@/components/SpecOpsDeployment';
import { useApiData } from '@/hooks/useApiData';

interface SpecOpsGroup {
  id: string;
  name: string;
  country: string;
  specialization: string;
  status: string;
  theaters: string[];
  covert_index: number;
}

interface ParamilitaryForce {
  id: string;
  name: string;
  country: string;
  operational_status: string;
  locations: string[];
  manpower_est: number;
  funding_source: string;
}

export default function SpecOpsPage() {
  const { data: groupsData, loading: groupsLoading, error: groupsError } = useApiData<SpecOpsGroup[]>('/api/spec-ops/groups', []);
  const { data: paraData, loading: paraLoading, error: paraError } = useApiData<ParamilitaryForce[]>('/api/spec-ops/paramilitary', []);

  const isLoading = groupsLoading || paraLoading;
  const hasError = groupsError || paraError;

  return (
    <PageWrapper title="COVERT OPERATIONS" subtitle="SHADOW WARFARE // TIER 1 & PARAMILITARY DEPLOYMENT TRACKER">
      <div className="max-w-7xl mx-auto space-y-8 pb-20 text-[#00e5ff]">
        {isLoading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs px-1">SCANNING_CLANDESTINE_NETWORKS...</div>}
        {hasError && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs px-1">INTEL_RETRIVAL_FAILURE: {groupsError || paraError}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <div className="bg-[#0a0a0a] border border-[#00e5ff]/20 rounded-xl overflow-hidden shadow-2xl">
              <SpecOpsDeployment groups={groupsData || []} paramilitary={paraData || []} />
            </div>
          </div>
          <div className="space-y-6">
            <section className="p-6 border border-white/10 bg-[#111] rounded-lg">
              <h4 className="text-[10px] font-black text-white mb-4 tracking-widest leading-none uppercase font-mono">Deniability Protocol</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic normal-case font-mono">
                Units listed under "Paramilitary" often maintain plausible deniability links to state intelligence services. Their movements frequently correlate with strategic resource security and influence expansion in developing nations.
              </p>
            </section>
            
            <section className="p-6 border border-[#ffbf00]/30 bg-[#ffbf00]/5 rounded-lg">
              <h4 className="text-[10px] font-black text-[#ffbf00] mb-3 leading-none uppercase font-mono tracking-tighter italic">// Proxy Escalation Index</h4>
              <div className="text-4xl font-black text-white italic tracking-tighter font-mono">
                {(groupsData?.filter(g => g.status === 'Deployed').length || 0) + (paraData?.filter(p => p.operational_status === 'High Activity').length || 0) > 4 ? '8.2' : '7.4'}
              </div>
              <div className="text-[9px] text-[#ffbf00]/70 mt-2 uppercase font-black font-mono">
                {isLoading ? 'CALCULATING...' : 'High probability of clandestine conflict trigger in Sahel theater.'}
              </div>
            </section>

            <div className="p-6 bg-white/5 border border-white/10 rounded-lg">
              <div className="flex justify-between items-center mb-4 font-mono text-[10px]">
                <span className="text-white/40 uppercase">Operation Density</span>
                <span className="text-[#00ff41] animate-pulse font-black">ENHANCED ACTIVITY</span>
              </div>
              <div className="h-1 bg-white/5 overflow-hidden">
                <div className="h-full bg-[#00ff41] w-[65%]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
