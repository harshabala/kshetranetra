'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Pipeline {
  id: string;
  name: string;
  type: string;
  region: string;
  length_km: number;
  capacity_bcm_year: number;
  status: string;
  criticality: string;
  notes: string;
}

export default function PipelinesPage() {
  const { data: pipelines, loading, error, apiError, isDemoData } = useApiData<Pipeline[]>('/api/pipelines', []);

  return (
    <PageWrapper title="ENERGY PIPELINE MONITORING" subtitle="STRATEGIC CORRIDORS // FLOW STABILITY // SABOTAGE VULNERABILITY ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-orange-400 animate-pulse font-mono py-2 uppercase text-[10px]">MONITORING_PRESSURE_VECTORS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">PIPELINE_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(pipelines || []).map((p) => (
            <div key={p.id} className="hud-panel p-8 border border-orange-500/10 hover:border-orange-500/40 transition-all bg-[#0a0908]/80 group relative overflow-hidden">
               <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-orange-500/5 to-transparent pointer-events-none" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[8px] text-orange-500/40 uppercase font-black tracking-widest mb-1">{p.type} Transmission</div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase group-hover:text-orange-400 transition-colors">
                      {p.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-[0.2em]">{p.region}</div>
                  </div>
                  <div className={`px-2 py-1 text-[9px] font-black uppercase border ${
                    p.criticality === 'Extreme' ? 'border-red-500/30 text-red-500' : 'border-orange-500/30 text-orange-400'
                  }`}>
                    {p.criticality}
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-white/5">
                    <div className="space-y-4">
                       <div className="space-y-1">
                          <h4 className="text-[8px] text-white/20 uppercase font-black">Capacity Profile</h4>
                          <div className="text-xl font-black text-white italic">
                             {p.capacity_bcm_year} <span className="text-[10px] text-white/40 not-italic uppercase">BCM/Year</span>
                          </div>
                       </div>
                       <div className="space-y-1">
                          <h4 className="text-[8px] text-white/20 uppercase font-black">Integrity Status</h4>
                          <div className="flex items-center gap-2">
                             <span className={`w-2 h-2 rounded-full ${p.status === 'Operational' ? 'bg-hud-green' : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'} animate-pulse`}></span>
                             <span className="text-xs font-black text-white italic uppercase tracking-widest">{p.status}</span>
                          </div>
                       </div>
                    </div>
                    <div className="space-y-4">
                       <div className="space-y-1">
                          <h4 className="text-[8px] text-white/20 uppercase font-black">Transmission Span</h4>
                          <div className="text-xl font-black text-white italic">
                             {p.length_km.toLocaleString()} <span className="text-[10px] text-white/40 not-italic uppercase">KM</span>
                          </div>
                       </div>
                    </div>
                  </div>

                  <div className="bg-orange-500/5 p-4 border border-orange-500/10 rounded">
                     <p className="text-[10px] text-white/50 font-mono italic leading-relaxed">
                       {p.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>
        
        <div className="bg-orange-500/5 border border-orange-500/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-black text-orange-500/10 italic font-mono tracking-tighter">FLOW_CON_A</div>
               <div className="text-xs font-black text-orange-500/40 italic font-mono tracking-tighter uppercase">ENERGY_WEAPONIZATION</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-orange-400 uppercase tracking-[0.2em] mb-2">Pressure Point Analysis</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Energy pipelines represent fixed-coordinate strategic vulnerabilities that are difficult to harden against state-level kinetic sabotage or hybrid gray-zone attacks. Real-time situational awareness of pressure anomalies and coastal surveillance of pipeline landing zones are critical for pre-empting supply disruptions that can collapse national industrial capacity within 72 hours of total flow failure.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
