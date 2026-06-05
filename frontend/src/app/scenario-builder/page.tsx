'use client'

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import { ScenarioBuilder } from '@/components/ScenarioBuilder';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_PRESETS = [
  {
    name: 'Taiwan Strait Crisis',
    desc: 'PLA amphibious assault on Taiwan with US/Japan intervention',
    config: { region: 'Indo-Pacific', terrain: 'Littoral', weather: 'Clear', sideA: ['CHN'], sideB: ['TWN', 'USA', 'JPN'], allianceInvolvement: true, forceA: 'Combined Arms', forceB: 'Air Superiority', objectiveA: 'Capture Objective', objectiveB: 'Defend Territory', roe: 'Weapons Free', nuclearThreshold: 'Last Resort', civilianPresence: 'Dense Urban' }
  },
  {
    name: 'India-Pakistan Kashmir Escalation',
    desc: 'Cross-border crisis escalating to conventional conflict in Kashmir',
    config: { region: 'South Asia', terrain: 'Mountain', weather: 'Clear', sideA: ['IND'], sideB: ['PAK'], allianceInvolvement: false, forceA: 'Mechanized', forceB: 'Mechanized', objectiveA: 'Capture Objective', objectiveB: 'Defend Territory', roe: 'Weapons Tight', nuclearThreshold: 'Last Resort', civilianPresence: 'Medium' }
  },
  {
    name: 'Baltic States Defense',
    desc: 'Russian incursion into Baltics triggering NATO Article 5',
    config: { region: 'Europe', terrain: 'Plains', weather: 'Snow', sideA: ['RUS', 'BLR'], sideB: ['USA', 'GBR', 'DEU', 'FRA', 'POL'], allianceInvolvement: true, forceA: 'Armored', forceB: 'Combined Arms', objectiveA: 'Capture Objective', objectiveB: 'Defend Territory', roe: 'Weapons Tight', nuclearThreshold: 'Last Resort', civilianPresence: 'Medium' }
  },
  {
    name: 'South China Sea Naval Clash',
    desc: 'Naval confrontation between China and Philippines/US near Spratlys',
    config: { region: 'Indo-Pacific', terrain: 'Archipelago', weather: 'Rain', sideA: ['CHN'], sideB: ['PHL', 'USA', 'AUS'], allianceInvolvement: true, forceA: 'Naval Task Force', forceB: 'Naval Task Force', objectiveA: 'Naval Blockade', objectiveB: 'Defend Territory', roe: 'Weapons Tight', nuclearThreshold: 'None', civilianPresence: 'Low' }
  },
  {
    name: 'Arctic Resource Conflict',
    desc: 'Territorial dispute over Arctic resources and shipping lanes',
    config: { region: 'Arctic', terrain: 'Arctic', weather: 'Extreme Cold', sideA: ['RUS'], sideB: ['NOR', 'USA', 'CAN', 'GBR'], allianceInvolvement: true, forceA: 'Naval Task Force', forceB: 'Light Infantry', objectiveA: 'Capture Objective', objectiveB: 'Defend Territory', roe: 'Weapons Hold', nuclearThreshold: 'None', civilianPresence: 'None' }
  }
];

export default function ScenarioBuilderPage() {
  const [activePreset, setActivePreset] = useState<any>(null);
  const { data: presets, loading, error, apiError, isDemoData } = useApiData('/api/templates', FALLBACK_PRESETS);

  return (
    <div className="min-h-screen bg-[#050508] p-8 font-mono">
      <div className="border-b border-slate-800 pb-6 mb-6">
        <div className="text-amber-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Wargaming Suite</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Scenario Builder</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Configure and launch custom war simulations with theater, forces, and engagement parameters.</p>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <ScenarioBuilder key={JSON.stringify(activePreset)} preset={activePreset || undefined} />
        </div>

        <div className="w-72 shrink-0 space-y-3">
          <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block">Preset Scenarios</span>
          {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
          {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
          {(presets || []).map((p, i) => (
            <button key={i} onClick={() => setActivePreset(p.config)}
              className="w-full text-left p-3 bg-[#0A0A0F] border border-slate-800 rounded-lg hover:border-slate-600 transition-all group">
              <span className="text-[10px] font-black text-white group-hover:text-cyan-400 transition-colors block">{p.name}</span>
              <span className="text-[8px] text-slate-600">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
