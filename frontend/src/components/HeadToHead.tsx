'use client';

import React, { useState } from 'react';

export interface EquipmentSpecs {
  weight?: string;
  speed?: string;
  range?: string;
  crew?: string;
  armament?: string;
  cost_usd_millions?: number;
}

export interface Equipment {
  name: string;
  country: string;
  specs: EquipmentSpecs;
}

export interface MatchupVerdict {
  firepower: string; // "a", "b", or "tie"
  protection: string;
  mobility: string;
  sensors: string;
  cost_effectiveness: string;
}

export interface Matchup {
  matchup_title: string;
  equipment_a: Equipment;
  equipment_b: Equipment;
  comparison_analysis: string;
  verdict: MatchupVerdict;
}

export interface HeadToHeadProps {
  matchups: Matchup[];
}

export default function HeadToHead({ matchups }: HeadToHeadProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!matchups || matchups.length === 0) {
    return <div className="text-[#ff0040] p-4 text-center font-mono">NO MATCHUP DATA AVAILABLE</div>;
  }

  const currentMatchup = matchups[selectedIndex];
  const { equipment_a: a, equipment_b: b, verdict } = currentMatchup;

  const specKeys: (keyof EquipmentSpecs)[] = ['weight', 'speed', 'range', 'crew', 'armament', 'cost_usd_millions'];
  const specLabels: Record<string, string> = {
    weight: 'WEIGHT / DISPL',
    speed: 'TOP SPEED',
    range: 'COMBAT RANGE',
    crew: 'CREW SIZE',
    armament: 'PRIMARY ARMAMENT',
    cost_usd_millions: 'UNIT COST (USD)'
  };

  const getWinnerColor = (side: 'a' | 'b', category: keyof MatchupVerdict) => {
    if (verdict[category] === side) return 'text-[#00ff41] font-bold';
    if (verdict[category] === 'tie') return 'text-[#ffbf00]';
    return 'text-gray-500';
  };

  const renderVerdictIcon = (category: string) => {
    switch (category) {
      case 'firepower': return '⚔️';
      case 'protection': return '🛡️';
      case 'mobility': return '⚡';
      case 'sensors': return '📡';
      case 'cost_effectiveness': return '💰';
      default: return '⚖️';
    }
  };

  return (
    <div className="bg-[#0d0f15] border border-white/10 rounded-md p-6 font-mono text-gray-300 max-w-5xl mx-auto w-full flex flex-col items-center">
      
      {/* Selector */}
      <div className="w-full flex justify-between items-center mb-8 border-b border-white/10 pb-4">
        <h2 className="text-2xl font-bold text-white tracking-widest uppercase">TACTICAL MATCHUPS</h2>
        <select 
          value={selectedIndex}
          onChange={(e) => setSelectedIndex(Number(e.target.value))}
          className="bg-black/80 border border-white/20 text-white px-4 py-2 hover:border-[#00e5ff] rounded focus:outline-none focus:border-[#00e5ff] tracking-widest cursor-pointer w-64 uppercase"
        >
          {matchups.map((m, idx) => (
            <option key={idx} value={idx}>{m.matchup_title}</option>
          ))}
        </select>
      </div>

      {/* Main Split Screen Area */}
      <div key={selectedIndex} className="relative w-full animate-in zoom-in-95 fade-in duration-500">
        
        {/* VS Badge */}
        <div className="absolute left-1/2 top-[10%] md:top-[120px] transform -translate-x-1/2 -translate-y-1/2 z-10 
                        bg-[#0d0f15] border-2 border-[#ffbf00] text-[#ffbf00] rounded-full w-14 h-14 
                        flex items-center justify-center font-black text-xl italic shadow-[0_0_15px_rgba(255,191,0,0.5)]">
          VS
        </div>

        <div className="flex flex-col md:flex-row w-full gap-4 relative">
          
          {/* Side A (BLUE) */}
          <div className="flex-1 bg-gradient-to-br from-[#004080]/20 to-black/80 border border-[#00e5ff]/30 rounded p-6 shadow-[inset_0_0_20px_rgba(0,229,255,0.05)]">
            <div className="flex flex-col items-center mb-6 text-center border-b border-[#00e5ff]/20 pb-4">
              <span className="text-[#00e5ff] font-bold text-xs tracking-widest mb-1 border border-[#00e5ff]/50 px-2 py-0.5 rounded">{a.country}</span>
              <h3 className="text-3xl font-black text-white italic">{a.name}</h3>
            </div>
            <div className="space-y-4">
              {specKeys.map(key => (
                <div key={key} className="flex flex-col text-sm border-b border-white/5 pb-1">
                  <span className="text-[10px] text-[#00e5ff]/70 tracking-widest">{specLabels[key]}</span>
                  <span className="text-white font-bold">{
                    key === 'cost_usd_millions' && a.specs[key] ? `$${a.specs[key]}M` : a.specs[key] || 'UNKNOWN'
                  }</span>
                </div>
              ))}
            </div>
          </div>

          {/* Side B (RED) */}
          <div className="flex-1 bg-gradient-to-bl from-[#800000]/20 to-black/80 border border-[#ff0040]/30 rounded p-6 shadow-[inset_0_0_20px_rgba(255,0,64,0.05)]">
             <div className="flex flex-col items-center mb-6 text-center border-b border-[#ff0040]/20 pb-4">
              <span className="text-[#ff0040] font-bold text-xs tracking-widest mb-1 border border-[#ff0040]/50 px-2 py-0.5 rounded">{b.country}</span>
              <h3 className="text-3xl font-black text-white italic">{b.name}</h3>
            </div>
            <div className="space-y-4">
              {specKeys.map(key => (
                <div key={key} className="flex flex-col text-sm border-b border-white/5 pb-1 md:items-end md:text-right">
                  <span className="text-[10px] text-[#ff0040]/70 tracking-widest">{specLabels[key]}</span>
                  <span className="text-white font-bold">{
                    key === 'cost_usd_millions' && b.specs[key] ? `$${b.specs[key]}M` : b.specs[key] || 'UNKNOWN'
                  }</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Verdict & Analysis */}
        <div className="mt-8 bg-black/60 border border-white/10 rounded p-6">
          <h4 className="text-center font-bold text-white tracking-widest uppercase mb-6 border-b border-white/10 pb-2">Technical Verdict Overview</h4>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-4 mb-8 text-center text-xs uppercase">
            {(Object.keys(verdict) as Array<keyof MatchupVerdict>).map((category) => (
               <div key={category} className="bg-black/50 border border-white/5 p-3 rounded flex flex-col items-center justify-center gap-2">
                 <span className="text-xl">{renderVerdictIcon(category)}</span>
                 <span className="text-gray-500 font-bold tracking-wider text-[9px]">{category.replace('_', ' ')}</span>
                 <div className="flex w-full justify-between px-2 mt-1 text-base">
                   <span className={getWinnerColor('a', category)}>{a.name}</span>
                   {verdict[category] === 'tie' && <span className="text-[#ffbf00] mx-1">=</span>}
                   {verdict[category] !== 'tie' && <span className="text-gray-700 font-normal mx-1">/</span>}
                   <span className={getWinnerColor('b', category)}>{b.name}</span>
                 </div>
               </div>
            ))}
          </div>

          <div className="text-sm text-gray-400 bg-white/5 p-4 rounded-md border border-white/5 italic leading-relaxed text-center max-w-4xl mx-auto">
            &quot;{currentMatchup.comparison_analysis}&quot;
          </div>
        </div>

      </div>
    </div>
  );
}
