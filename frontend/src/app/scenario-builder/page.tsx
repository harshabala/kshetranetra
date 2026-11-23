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
    <div className="min-h-screen bg-canvas p-8 font-mono">
      <div className="border-b border-hairline pb-6 mb-6">
        <div className="text-accent-sunset text-xs font-normal tracking-caption-mono-sm mb-2 uppercase">Wargaming Suite</div>
        <h1 className="text-4xl md:text-5xl font-normal text-ink tracking-tighter uppercase">Scenario Builder</h1>
        <p className="text-body-mid text-sm mt-2 italic">Configure and launch custom war simulations with theater, forces, and engagement parameters.</p>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <ScenarioBuilder key={JSON.stringify(activePreset)} preset={activePreset || undefined} />
        </div>

        <div className="w-72 shrink-0 space-y-3">
          <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block">Preset Scenarios</span>
          {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
          {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
          {(presets || []).map((p, i) => (
            <button key={i} onClick={() => setActivePreset(p.config)}
              className="w-full text-left p-3 bg-canvas border border-hairline rounded-sm hover:border-hairline transition-all group">
              <span className="text-[11px] font-normal text-ink group-hover:text-accent-breeze transition-colors block">{p.name}</span>
              <span className="text-[11px] text-body-mid">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
