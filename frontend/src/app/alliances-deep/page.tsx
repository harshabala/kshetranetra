'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Alliance {
  alliance_id: string;
  name: string;
  type: string;
  established_year: number;
  key_members: string[];
  total_members: number;
  core_treaty_article: string;
  primary_adversary_focus: string;
  structural_integrity: string;
  military_integration_level: string;
  combined_defense_budget_estimate: number;
  strengths: string[];
  weaknesses: string[];
}

const INTEGRITY_COLOR: Record<string, string> = {
  extreme: HUD.cyan,
  high: HUD.green,
  moderate: '#ff9800',
  low: '#ff4040',
};

export default function AlliancesDeepPage() {
  const { data: alliances, loading, error, apiError, isDemoData } = useApiData<Alliance[]>('/api/alliances-data', []);
  const [selected, setSelected] = useState<string | null>(null);

  const selectedAlliance = alliances?.find(a => a.alliance_id === selected) || null;

  return (
    <PageWrapper title="GLOBAL ALLIANCE NETWORKS" subtitle="MULTILATERAL SECURITY PACTS // STRUCTURAL INTEGRITY // COMBINED POWER ASSESSMENT" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset-soft animate-pulse font-mono text-[10px] uppercase py-2">MAPPING_ALLIANCE_ARCHITECTURES...</div>}
        {error && <div className="text-hostile font-mono text-[10px] uppercase py-2">ALLIANCE_FEED_DOWN: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Alliance Card List */}
          <div className="space-y-4 lg:col-span-1">
            {(alliances || []).map(a => {
              const intColor = INTEGRITY_COLOR[a.structural_integrity] || '#a0a0a0';
              return (
                <button
                  key={a.alliance_id}
                  onClick={() => setSelected(selected === a.alliance_id ? null : a.alliance_id)}
                  className={`w-full text-left border p-5 transition-all group ${ selected === a.alliance_id ? 'border-white/30 bg-white/5' : 'border-hairline hover:border-white/15' }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="text-sm font-normal text-ink italic tracking-tight group-hover:text-accent-sunset-soft transition-colors pr-2">
                      {a.name}
                    </div>
                    <div className="text-[8px] font-normal uppercase px-1.5 py-1 border shrink-0" style={{ color: intColor, borderColor: intColor + '40' }}>
                      {a.structural_integrity}
                    </div>
                  </div>
                  <div className="flex gap-3 text-[9px] text-body-mid font-mono">
                    <span>EST. {a.established_year}</span>
                    <span>•</span>
                    <span>{a.total_members} MEMBERS</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {a.key_members.slice(0, 5).map(m => (
                      <span key={m} className="text-[8px] text-body-mid bg-white/5 px-1.5 py-0.5 font-mono">{m}</span>
                    ))}
                    {a.key_members.length > 5 && <span className="text-[8px] text-body-mid italic">+{a.key_members.length - 5}</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Panel */}
          <div className="lg:col-span-2">
            {selectedAlliance ? (
              <div className="border border-hairline p-8 h-full space-y-8">
                <div>
                  <div className="text-[9px] text-accent-sunset-soft/60 font-normal uppercase tracking-caption-mono-sm mb-1">{selectedAlliance.type}</div>
                  <h2 className="text-3xl font-normal text-ink italic tracking-tighter">{selectedAlliance.name}</h2>
                  <div className="text-[10px] text-body-mid font-mono mt-1">{selectedAlliance.core_treaty_article}</div>
                </div>

                {/* Combined Budget */}
                <div className="grid grid-cols-3 gap-4 py-6 border-y border-hairline">
                  {[
                    { label: 'Members', value: selectedAlliance.total_members },
                    { label: 'Est. Year', value: selectedAlliance.established_year },
                    { label: 'Def. Budget', value: `$${(selectedAlliance.combined_defense_budget_estimate / 1e12).toFixed(2)}T` },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <div className="text-[8px] text-ink/20 uppercase font-normal">{s.label}</div>
                      <div className="text-xl font-normal text-ink mt-1">{s.value}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="text-[9px] text-emerald-400/60 font-normal uppercase tracking-caption-mono-sm">Strategic Strengths</h4>
                    <div className="space-y-2">
                      {selectedAlliance.strengths.map((s, i) => (
                        <div key={i} className="flex gap-2 text-[9px] text-body-mid italic">
                          <span className="text-emerald-500 mt-0.5 shrink-0">▸</span>{s}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-[9px] text-hostile/60 font-normal uppercase tracking-caption-mono-sm">Structural Weaknesses</h4>
                    <div className="space-y-2">
                      {selectedAlliance.weaknesses.map((w, i) => (
                        <div key={i} className="flex gap-2 text-[9px] text-body-mid italic">
                          <span className="text-hostile/60 mt-0.5 shrink-0">▸</span>{w}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-accent-sunset/5 border border-accent-sunset/10 p-4 text-[9px] text-body-mid italic">
                  <span className="text-accent-sunset-soft/60 font-normal uppercase not-italic">Primary Adversary Focus: </span>
                  {selectedAlliance.primary_adversary_focus}
                </div>
              </div>
            ) : (
              <div className="border border-hairline h-full flex items-center justify-center min-h-[400px]">
                <div className="text-center space-y-2">
                  <div className="text-4xl font-normal text-ink/5 italic">SELECT</div>
                  <div className="text-[10px] text-ink/20 font-mono uppercase">Click an alliance to view deep analysis</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
