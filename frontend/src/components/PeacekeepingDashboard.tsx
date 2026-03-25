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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#0a0a0a] border-l-4 border-[#4b92db] p-6 shadow-lg shadow-[#4b92db]/5">
        <div className="space-y-1">
          <div className="text-[10px] text-[#4b92db] uppercase font-bold tracking-widest">Active UN Missions</div>
          <div className="text-3xl font-black text-white">{missions.length}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[10px] text-[#4b92db] uppercase font-bold tracking-widest">Global Blue Helmets</div>
          <div className="text-3xl font-black text-white">{totalPersonnel.toLocaleString()}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[10px] text-[#4b92db] uppercase font-bold tracking-widest">Annual Budget</div>
          <div className="text-3xl font-black text-white">${(totalBudget / 1000).toFixed(2)}B USD</div>
        </div>
      </div>

      {/* Mission Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {missions.map(mission => (
          <div key={mission.mission_name} className="bg-[#111] border border-white/5 p-5 relative group hover:border-[#4b92db]/30 transition-all">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span className="text-[#4b92db]">UN</span> {mission.mission_name}
                </h3>
                <div className="text-xs text-[#4b92db]/70 uppercase tracking-tighter">Loc: {mission.country} // Est: {mission.mandate_start}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-white/30 uppercase">Budget</div>
                <div className="text-[#4b92db] font-bold">${mission.annual_budget_usd_millions}M</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-4">
              {/* Personnel Stacked Bar */}
              <div className="space-y-2">
                <div className="text-[10px] text-white/40 uppercase">Force Strength</div>
                <div className="h-4 w-full bg-white/5 flex">
                  {['troops', 'police', 'civilian'].map((type, idx) => {
                    const val = mission.personnel[type as keyof typeof mission.personnel];
                    const total = mission.personnel.troops + mission.personnel.police + mission.personnel.civilian;
                    const pct = (val / total) * 100;
                    const colors = ['bg-[#4b92db]', 'bg-[#00e5ff]', 'bg-white/40'];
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
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#4b92db] uppercase">TRP: {mission.personnel.troops}</span>
                  <span className="text-white/40 uppercase">Total: {mission.personnel.troops + mission.personnel.police + mission.personnel.civilian}</span>
                </div>
              </div>

              {/* Effectiveness Gauge */}
              <div className="space-y-2 text-right">
                <div className="text-[10px] text-white/40 uppercase">Effectiveness Rating</div>
                <div className="flex items-center justify-end gap-2">
                  <div className="w-24 h-2 bg-white/5 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-red-500 via-[#ffbf00] to-[#00ff41]" 
                      style={{ width: `${mission.effectiveness_rating * 10}%` }}
                    />
                  </div>
                  <span className="text-lg font-bold text-white">{mission.effectiveness_rating}/10</span>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="text-[10px] text-white/40 uppercase mb-2">Primary Mandate</div>
              <p className="text-xs text-white/80 italic border-l border-[#4b92db]/30 pl-3 py-1">
                "{mission.mandate_summary}"
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-white/40 uppercase">Core Contributors</div>
              <div className="flex flex-wrap gap-2">
                {mission.contributing_countries.map(country => (
                  <span key={country} className="px-2 py-0.5 bg-[#4b92db]/10 text-[#4b92db] text-[10px] border border-[#4b92db]/20">
                    {country}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="mt-4 flex gap-4 text-[10px]">
              <div className="text-[#ff0040]/70 uppercase">Challenges: {mission.challenges.slice(0, 2).join(' // ')}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PeacekeepingDashboard;
