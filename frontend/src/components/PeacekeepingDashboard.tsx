'use client';

import React from 'react';

interface Mission {
  mission_name: string;
  country: string;
  mandate_start: string;
  personnel: { troops: number; police: number; civilian: number };
  contributing_countries: string[];
  annual_budget_usd_millions: number;
  mandate_summary: string;
  challenges: string[];
  effectiveness_rating: number;
}

interface Props {
  missions: Mission[];
}

const PeacekeepingDashboard: React.FC<Props> = ({ missions }) => {
  const totalPersonnel = missions.reduce((sum, m) => sum + m.personnel.troops + m.personnel.police + m.personnel.civilian, 0);
  const totalBudget = missions.reduce((sum, m) => sum + m.annual_budget_usd_millions, 0);

  return (
    <div className="space-y-8 font-mono text-sm">
      {/* Global Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-canvas border border-hairline p-6 rounded-sm">
        <div className="space-y-1">
          <div className="text-[11px] text-accent-breeze uppercase font-normal tracking-caption-mono-sm">Active UN Missions</div>
          <div className="text-3xl font-normal text-ink">{missions.length}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-accent-breeze uppercase font-normal tracking-caption-mono-sm">Global Blue Helmets</div>
          <div className="text-3xl font-normal text-ink">{totalPersonnel.toLocaleString()}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-accent-breeze uppercase font-normal tracking-caption-mono-sm">Annual Budget</div>
          <div className="text-3xl font-normal text-ink">${(totalBudget / 1000).toFixed(2)}B USD</div>
        </div>
      </div>

      {/* Mission Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {missions.map(mission => (
          <div key={mission.mission_name} className="bg-canvas-card border border-hairline p-5 relative group hover:border-hairline/30 transition-all">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-normal text-ink flex items-center gap-2">
                  <span className="text-accent-breeze">UN</span> {mission.mission_name}
                </h3>
                <div className="text-xs text-accent-breeze/70 uppercase tracking-tighter">Loc: {mission.country} // Est: {mission.mandate_start}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-body-mid uppercase">Budget</div>
                <div className="text-accent-breeze font-normal">${mission.annual_budget_usd_millions}M</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-4">
              {/* Personnel Stacked Bar */}
              <div className="space-y-2">
                <div className="text-[11px] text-body-mid uppercase">Force Strength</div>
                <div className="h-4 w-full bg-white/5 flex">
                  {['troops', 'police', 'civilian'].map((type, idx) => {
                    const val = mission.personnel[type as keyof typeof mission.personnel];
                    const total = mission.personnel.troops + mission.personnel.police + mission.personnel.civilian;
                    const pct = (val / total) * 100;
                    const colors = ['bg-accent-breeze', 'bg-accent-breeze', 'bg-white/40'];
                    return (
                      <div 
                        key={type} 
                        style={{ width: `${pct}%` }} 
                        className={`${colors[idx]} h-full`}
                        title={`${type.toUpperCase()}: ${val}`}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-accent-breeze uppercase">TRP: {mission.personnel.troops}</span>
                  <span className="text-body-mid uppercase">Total: {mission.personnel.troops + mission.personnel.police + mission.personnel.civilian}</span>
                </div>
              </div>

              {/* Effectiveness Gauge */}
              <div className="space-y-2 text-right">
                <div className="text-[11px] text-body-mid uppercase">Effectiveness Rating</div>
                <div className="flex items-center justify-end gap-2">
                  <div className="w-24 h-2 bg-white/5 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-hostile via-accent-sunset to-accent-breeze" 
                      style={{ width: `${mission.effectiveness_rating * 10}%` }}
                    />
                  </div>
                  <span className="text-lg font-normal text-ink">{mission.effectiveness_rating}/10</span>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="text-[11px] text-body-mid uppercase mb-2">Primary Mandate</div>
              <p className="text-xs text-ink/80 italic border-l border-hairline/30 pl-3 py-1">
                "{mission.mandate_summary}"
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] text-body-mid uppercase">Core Contributors</div>
              <div className="flex flex-wrap gap-2">
                {mission.contributing_countries.map(country => (
                  <span key={country} className="px-2 py-0.5 bg-accent-breeze/10 text-accent-breeze text-[11px] border border-hairline/20">
                    {country}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="mt-4 flex gap-4 text-[11px]">
              <div className="text-hostile/70 uppercase">Challenges: {mission.challenges.slice(0, 2).join(' // ')}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PeacekeepingDashboard;
