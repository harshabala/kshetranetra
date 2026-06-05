'use client';

import React, { useState, useMemo } from 'react';
import { AfterActionReport } from '@/components/AfterActionReport';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface AARData {
  conflict: string;
  duration_days: number;
  belligerents: {
    side_a: string[];
    side_b: string[];
  };
  initial_force_ratio: string;
  surprise_factor: boolean;
  key_turning_points: Array<{ day: number; event: string }>;
  outcome: string;
  casualties: Record<string, number>;
  equipment_losses: Record<string, number>;
  lessons_learned: string[];
  relevance_to_simulation: string;
}

export default function AARPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<AARData[]>('/api/aar', []);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const mappedReports = useMemo(() => {
    return (data || []).map(r => ({
      scenario_name: r.conflict,
      duration_turns: r.duration_days,
      outcome: r.outcome.toUpperCase(),
      winner: r.belligerents.side_a.join(', '), // Simplification for display
      forces_committed: {
        side_a: { personnel: 0, tanks: 0, aircraft: 0, naval_vessels: 0 }, // Backend doesn't have detailed breakdown yet
        side_b: { personnel: 0, tanks: 0, aircraft: 0, naval_vessels: 0 }
      },
      casualties: {
        side_a: { personnel: Object.values(r.casualties).slice(0, 1)[0] || 0, tanks: 0, aircraft: 0, naval_vessels: 0 },
        side_b: { personnel: Object.values(r.casualties).slice(1).reduce((a, b) => a + b, 0) || 0, tanks: 0, aircraft: 0, naval_vessels: 0 }
      },
      key_events: r.key_turning_points.map(kp => ({
        turn: kp.day,
        description: kp.event,
        impact: "STRATEGIC_SHIFT_DETECTED"
      })),
      lessons_learned: r.lessons_learned,
      strategic_assessment: r.relevance_to_simulation,
      maps_and_diagrams: []
    }));
  }, [data]);

  return (
    <PageWrapper title="AFTER-ACTION REPORTS" subtitle="INTELLIGENCE LIBRARY // COMPREHENSIVE POST-CONFLICT ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs px-1">ACCESSING_SECURE_ARCHIVES...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs px-1">ARCHIVE_LINK_FAILURE: {error}</div>}

        {selectedIdx === null ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mappedReports.map((r, i) => {
              const totalCasA = r.casualties.side_a.personnel;
              const totalCasB = r.casualties.side_b.personnel;
              return (
                <div 
                  key={i} 
                  onClick={() => setSelectedIdx(i)}
                  className="bg-[#111] border border-white/5 rounded-2xl p-6 hover:border-[#00e5ff]/30 transition-all cursor-pointer group shadow-inner flex flex-col h-full"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-sm font-black text-white group-hover:text-[#00e5ff] transition-colors uppercase font-mono tracking-tighter leading-tight italic">
                      {r.scenario_name}
                    </h3>
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-lg border font-mono tracking-tighter shrink-0 ${
                      r.outcome.includes('DECISIVE') ? 'text-[#00ff41] border-[#00ff41]/30 bg-[#00ff41]/10' :
                      r.outcome.includes('STALEMATE') ? 'text-[#ffbf00] border-[#ffbf00]/30 bg-[#ffbf00]/10' :
                      'text-[#00ff41] border-[#00ff41]/30 bg-[#00ff41]/10'
                    }`}>
                      {r.outcome}
                    </span>
                  </div>
                  
                  <div className="flex flex-col gap-1 text-[9px] text-gray-500 mb-4 font-mono uppercase tracking-widest font-black">
                    <div className="flex justify-between">
                      <span>OPERATIONAL_DURATION:</span>
                      <span className="text-white italic">{r.duration_turns}_DAYS</span>
                    </div>
                    <div className="flex justify-between">
                      <span>PRIMARY_VICTOR:</span>
                      <span className="text-white italic">{r.winner}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-[9px] mb-6 border-t border-white/5 pt-4">
                    <div className="flex flex-col">
                      <span className="text-blue-500 font-black font-mono">BLUE_CASUALTIES</span>
                      <span className="text-white font-black font-mono tracking-tighter">{totalCasA.toLocaleString()}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-red-500 font-black font-mono">RED_CASUALTIES</span>
                      <span className="text-white font-black font-mono tracking-tighter">{totalCasB.toLocaleString()}</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-gray-600 font-mono italic mt-auto line-clamp-3 leading-relaxed normal-case">
                    {r.strategic_assessment}
                  </p>
                  
                  <div className="mt-6 pt-4 border-t border-white/5 text-center group-hover:text-[#00e5ff]">
                    <span className="text-[10px] font-black font-mono tracking-widest uppercase animate-pulse">DECRYPT_REPORT_DATA &gt;&gt;</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <button 
              onClick={() => setSelectedIdx(null)}
              className="mb-8 px-6 py-3 text-[10px] font-black uppercase border border-white/10 text-gray-500 rounded-xl hover:text-[#00e5ff] hover:border-[#00e5ff]/30 transition-all font-mono tracking-widest bg-[#111]"
            >
              &lt;&lt; RETURN_TO_ARCHIVE_INDEX
            </button>
            <div className="bg-[#111] border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 font-mono text-[8px] text-[#00e5ff]/20 font-black uppercase tracking-[1em] pointer-events-none">
                SECURE_DOCUMENT // CLASSIFIED_EYES_ONLY
              </div>
              <AfterActionReport report={mappedReports[selectedIdx]} />
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
