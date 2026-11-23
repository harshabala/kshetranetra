'use client';

import React, { useState, useMemo } from 'react';
import { AfterActionReport } from '@/components/AfterActionReport';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';
import { EmptyState } from '@/components/ui';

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
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">ACCESSING_SECURE_ARCHIVES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">ARCHIVE_LINK_FAILURE: {error}</div>}

        {selectedIdx === null ? (
          mappedReports.length === 0 && !loading && !error ? (
            <EmptyState
              title="No After-Action Reports Available"
              description="Classified debrief records and tactical analysis will appear once combat operations are logged."
              actionLabel="Return to War Room"
              actionHref="/play"
            />
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mappedReports.map((r, i) => {
              const totalCasA = r.casualties.side_a.personnel;
              const totalCasB = r.casualties.side_b.personnel;
              return (
                <div 
                  key={i} 
                  onClick={() => setSelectedIdx(i)}
                  tabIndex={0}
                  role="button"
                  aria-label={`View after-action report for ${r.scenario_name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIdx(i);
                    }
                  }}
                  className="bg-canvas-card border border-hairline rounded-sm p-6 hover:border-accent-twilight/30 transition-all cursor-pointer group flex flex-col h-full"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-sm font-normal text-ink group-hover:text-accent-twilight transition-colors uppercase font-mono tracking-tighter leading-tight italic">
                      {r.scenario_name}
                    </h3>
                    <span className={`text-[11px] font-normal uppercase px-2 py-0.5 rounded-sm border font-mono tracking-tighter shrink-0 ${ r.outcome.includes('DECISIVE') ? 'text-ink border-hairline bg-canvas-soft' : r.outcome.includes('STALEMATE') ? 'text-accent-sunset border-accent-sunset/30 bg-accent-sunset/10' : 'text-ink border-hairline bg-canvas-soft' }`}>
                      {r.outcome}
                    </span>
                  </div>
                  
                  <div className="flex flex-col gap-1 text-[11px] text-body-mid mb-4 font-mono uppercase tracking-caption-mono-sm font-normal">
                    <div className="flex justify-between">
                      <span>OPERATIONAL_DURATION:</span>
                      <span className="text-ink italic">{r.duration_turns}_DAYS</span>
                    </div>
                    <div className="flex justify-between">
                      <span>OPERATIONAL OUTCOME: TACTICAL DECISION:</span>
                      <span className="text-ink italic">{r.winner}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-[11px] mb-6 border-t border-hairline pt-4">
                    <div className="flex flex-col">
                      <span className="text-accent-breeze font-normal font-mono">FRIENDLY CASUALTIES</span>
                      <span className="text-ink font-normal font-mono tracking-tighter">{totalCasA.toLocaleString()}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-hostile font-normal font-mono">OPFOR ATTRITION</span>
                      <span className="text-ink font-normal font-mono tracking-tighter">{totalCasB.toLocaleString()}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-body-mid font-mono italic mt-auto line-clamp-3 leading-relaxed normal-case">
                    {r.strategic_assessment}
                  </p>
                  
                  <div className="mt-6 pt-4 border-t border-hairline text-center group-hover:text-accent-twilight">
                    <span className="text-[11px] font-normal font-mono tracking-caption-mono-sm uppercase animate-pulse">ACCESS DECLASSIFIED AAR &gt;&gt;</span>
                  </div>
                </div>
              );
            })}
          </div>
          )
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <button 
              onClick={() => setSelectedIdx(null)}
              className="mb-8 px-6 py-3 text-[11px] font-normal uppercase border border-hairline text-body-mid rounded-sm hover:text-accent-twilight hover:border-accent-twilight/30 transition-all font-mono tracking-caption-mono-sm bg-canvas-card"
            >
              &lt;&lt; RETURN_TO_ARCHIVE_INDEX
            </button>
            <div className="bg-canvas-card border border-hairline rounded-sm p-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 font-mono text-[11px] text-accent-twilight/20 font-normal uppercase tracking-[1em] pointer-events-none">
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
