'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface TrainingProgram {
  program_name: string;
  country: string;
  branch: string;
  duration_weeks: number;
  intensity: 'Extreme' | 'Very High' | 'High' | 'Moderate';
  focus_areas: string[];
  throughput_annual: number;
  attrition_rate: number;
  current_status: string;
  description: string;
}

export default function TrainingPage() {
  const { data: programs, loading, error, apiError, isDemoData } = useApiData<TrainingProgram[]>('/api/training', []);

  return (
    <PageWrapper title="MILITARY TRAINING & READINESS" subtitle="ELITE QUALIFICATION COURSES // ATTRITION MONITORING // FORCE MULTIPLIER DEVELOPMENT" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">MONITORING_READINESS_METRICS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">READINESS_DATA_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(programs || []).map((program, i) => (
            <div key={i} className="hud-panel p-6 space-y-6 border border-white/5 bg-[#0a0a0a] group hover:border-[#00ff41]/30 transition-all">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[9px] text-white/30 uppercase font-bold tracking-widest">{program.country} // {program.branch}</div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-[#00ff41] transition-colors">
                      {program.program_name}
                    </h3>
                  </div>
                  <div className={`px-2 py-0.5 text-[8px] font-black uppercase border ${
                    program.intensity === 'Extreme' ? 'border-red-500/30 text-red-500' : 'border-[#00ff41]/30 text-[#00ff41]'
                  }`}>
                    {program.intensity}
                  </div>
               </div>

               <p className="text-[11px] text-white/50 font-mono italic leading-relaxed">
                 {program.description}
               </p>

               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <div className="text-[8px] text-white/20 uppercase font-black">Duration</div>
                     <div className="text-xs font-mono text-white/80">{program.duration_weeks} Weeks</div>
                  </div>
                  <div className="space-y-1">
                     <div className="text-[8px] text-white/20 uppercase font-black">Annual Throughput</div>
                     <div className="text-xs font-mono text-white/80">{program.throughput_annual} Personnel</div>
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between items-end">
                     <div className="text-[8px] text-white/20 uppercase font-black">Attrition Rate</div>
                     <div className="text-[10px] font-mono text-red-500">{program.attrition_rate}%</div>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                     <div className="h-full bg-red-500/40" style={{ width: `${program.attrition_rate}%` }} />
                  </div>
               </div>

               <div className="pt-4 border-t border-white/5">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-2">Core Competencies</div>
                  <div className="flex flex-wrap gap-2">
                     {program.focus_areas.map((area, ai) => (
                       <span key={ai} className="px-1.5 py-0.5 bg-[#00ff41]/5 border border-[#00ff41]/10 text-[8px] text-[#00ff41]/60 uppercase font-mono">
                         {area}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
