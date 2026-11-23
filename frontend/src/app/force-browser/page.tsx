'use client'

import React, { useMemo } from 'react';
import { formatApiError } from '@/lib/api-errors';
import { ForceInventoryBrowser } from '@/components/ForceInventoryBrowser';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_AIR_FORCES = require('@/data/seed/air_forces.json') as any[];
const FALLBACK_NAVAL_FORCES = require('@/data/seed/naval_forces.json') as any[];
const FALLBACK_ARMY_FORCES = require('@/data/seed/army_forces.json') as any[];

const FLAGS: Record<string, string> = {
  USA: '🇺🇸', CHN: '🇨🇳', RUS: '🇷🇺', IND: '🇮🇳', PAK: '🇵🇰',
  ISR: '🇮🇱', GBR: '🇬🇧', FRA: '🇫🇷', JPN: '🇯🇵', KOR: '🇰🇷'
};

// One row per country from GET /api/forces/summary; a branch is null when
// that country has no profile for it.
interface ForceSummaryRow {
  country_code: string;
  air: any | null;
  naval: any | null;
  army: any | null;
}

export default function ForceBrowserPage() {
  const { data: summary, loading, error } = useApiData<ForceSummaryRow[]>('/api/forces/summary', []);
  const forcesData = useMemo(() => {
    const rows = summary ?? [];
    if (rows.length === 0) {
      return { air: FALLBACK_AIR_FORCES, naval: FALLBACK_NAVAL_FORCES, army: FALLBACK_ARMY_FORCES };
    }
    return {
      air: rows.map((row) => row.air).filter(Boolean),
      naval: rows.map((row) => row.naval).filter(Boolean),
      army: rows.map((row) => row.army).filter(Boolean),
    };
  }, [summary]);
  const airForcesData = forcesData.air;
  const navalForcesData = forcesData.naval;
  const armyForcesData = forcesData.army;

  const totalAircraft = airForcesData.reduce((a: number, c: any) => a + c.total_aircraft, 0);
  const totalVessels = navalForcesData.reduce((a: number, c: any) => a + c.total_vessels, 0);
  const totalTanks = armyForcesData.reduce((a: number, c: any) =>
    a + (c.main_battle_tanks?.reduce((b: number, t: any) => b + t.quantity, 0) || 0), 0);
  const totalPersonnel = armyForcesData.reduce((a: number, c: any) =>
    a + (c.active_personnel || 0) + (c.reserve_personnel || 0), 0);

  return (
    <div className="min-h-screen bg-canvas p-8 space-y-6 font-mono">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="border-b border-hairline pb-6">
        <div className="text-accent-breeze text-xs font-normal tracking-caption-mono-sm mb-2 uppercase">Strategic Intelligence</div>
        <h1 className="text-4xl md:text-5xl font-normal text-ink tracking-tighter uppercase">Global Force Inventory</h1>
        <p className="text-body-mid text-sm mt-2 italic">Comprehensive military inventories for 10 major powers — army, navy, and air force platforms.</p>
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Military Aircraft" value={totalAircraft} icon="✈️" />
        <StatCard label="Total Naval Vessels" value={totalVessels} icon="🚢" />
        <StatCard label="Main Battle Tanks" value={totalTanks} icon="🛡️" />
        <StatCard label="Total Personnel" value={totalPersonnel} icon="👥" />
      </div>

      {/* Country Quick Cards */}
      <div className="flex flex-wrap gap-3">
        {armyForcesData.map((army: any) => {
          const air = airForcesData.find((a: any) => a.country_code === army.country_code);
          const navy = navalForcesData.find((n: any) => n.country_code === army.country_code);
          return (
            <div key={army.country_code} className="px-3 py-2 bg-canvas-soft border border-hairline rounded flex items-center gap-2 hover:border-hairline transition-colors">
              <span className="text-lg">{FLAGS[army.country_code] || '🏳️'}</span>
              <div className="text-[11px] text-body-mid space-x-3">
                <span><b className="text-body">{(army.active_personnel / 1000).toFixed(0)}K</b> troops</span>
                <span><b className="text-body">{air?.combat_aircraft || 0}</b> combat a/c</span>
                <span><b className="text-body">{navy?.total_vessels || 0}</b> ships</span>
              </div>
            </div>
          );
        })}
      </div>

      <ForceInventoryBrowser airForces={airForcesData} navalForces={navalForcesData} armyForces={armyForcesData} />
    </div>
  );
}

const StatCard: React.FC<{ label: string; value: number; icon: string }> = ({ label, value, icon }) => (
  <div className="p-4 bg-canvas border border-hairline rounded-sm text-center">
    <span className="text-2xl block mb-2">{icon}</span>
    <span className="text-2xl font-normal text-ink">{value.toLocaleString()}</span>
    <span className="text-[11px] text-body-mid font-normal uppercase block mt-1">{label}</span>
  </div>
);
