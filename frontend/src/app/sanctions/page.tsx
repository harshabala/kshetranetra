'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import SanctionsTracker from '@/components/SanctionsTracker';
import { useApiData } from '@/hooks/useApiData';

interface SanctionRegime {
  target_country: string;
  imposing_bodies: Array<{
    name: string;
    type: string;
    sectors_affected: string[];
    key_measures: string[];
    date_imposed: string;
  }>;
  impact_assessment: {
    gdp_impact_percent: number;
    trade_reduction_percent: number;
    defense_procurement_impact: string;
  };
  evasion_methods: string[];
  enforcement_gaps: string[];
}

export default function SanctionsPage() {
  const { data: sanctionsData, loading, error, apiError, isDemoData } = useApiData<SanctionRegime[]>('/api/sanctions', []);

  const totalEntities = sanctionsData?.length || 0;
  let mostSanctioned = sanctionsData?.[0];
  let maxBodies = 0;
  
  const sectorCount: Record<string, number> = {};
  
  sanctionsData?.forEach(regime => {
    const bodyCount = regime.imposing_bodies.length;
    if (bodyCount > maxBodies) {
      maxBodies = bodyCount;
      mostSanctioned = regime;
    }
    
    regime.imposing_bodies.forEach(body => {
      body.sectors_affected.forEach(sector => {
         sectorCount[sector] = (sectorCount[sector] || 0) + 1;
      });
    });
  });

  const sortedSectors = Object.entries(sectorCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <PageWrapper title="SANCTIONS & ECONOMIC WARFARE" subtitle="GEOPOLITICAL ECONOMICS // GLOBAL COMPLIANCE & COERCION MONITOR" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-12">

        {/* Global Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-cyan-500/30 transition-all duration-300">
             <span className="text-[10px] text-cyan-500 uppercase tracking-widest font-black">TOTAL_REGIMES_ACTIVE</span>
             <span className="text-4xl font-black text-white group-hover:text-cyan-400 transition-colors">{totalEntities}</span>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-cyan-500 w-full animate-pulse"></div>
             </div>
          </div>
          
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-red-500/30 transition-all duration-300">
             <span className="text-[10px] text-red-500 uppercase tracking-widest font-black">PEAK_COERCION_TARGET</span>
             <div className="flex items-baseline gap-3">
               <span className="text-4xl font-black text-white group-hover:text-red-400 transition-colors">
                 {mostSanctioned?.target_country || 'N/A'}
               </span>
               <span className="text-xs text-slate-500 font-bold tracking-tighter uppercase">[{maxBodies}_BODIES]</span>
             </div>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-red-500 w-full"></div>
             </div>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-amber-500/30 transition-all duration-300">
             <span className="text-[10px] text-amber-500 uppercase tracking-widest font-black">CRITICAL_SECTOR_PRESSURE</span>
             <div className="flex gap-2 text-[10px] text-slate-400 mt-1 flex-wrap font-black">
               {sortedSectors.map(([sec, count]) => (
                  <span key={sec} className="bg-black/40 border border-white/5 px-2 py-1 flex items-center gap-2 rounded hover:bg-amber-500/10 hover:text-amber-400 transition-colors">
                    {sec} <span className="text-slate-600">x{count}</span>
                  </span>
               ))}
             </div>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-amber-500 w-[75%]"></div>
             </div>
          </div>
        </div>

        <section className="flex-1 w-full pb-20">
          <SanctionsTracker sanctions={(sanctionsData || []).map((r: SanctionRegime) => ({
            target_entity: r.target_country === 'RUS' ? 'Russian Federation' : r.target_country,
            target_country: r.target_country,
            imposed_by: r.imposing_bodies.map((b: any) => b.name),
            type: 'economic',
            sector: r.imposing_bodies[0]?.sectors_affected[0] || 'Multiple',
            date_imposed: r.imposing_bodies[0]?.date_imposed || '2025',
            status: 'active',
            description: r.impact_assessment.defense_procurement_impact,
            impact_level: 'high'
          }))} />
        </section>

      </div>
    </PageWrapper>
  );
}
