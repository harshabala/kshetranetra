'use client'

import React from 'react';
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

export default function ForceBrowserPage() {
  const { data: forcesData, loading, error, apiError, isDemoData } = useApiData<{ air: any[]; naval: any[]; army: any[] }>('/api/forces', { air: FALLBACK_AIR_FORCES, naval: FALLBACK_NAVAL_FORCES, army: FALLBACK_ARMY_FORCES });
  const airForcesData = forcesData?.air || FALLBACK_AIR_FORCES;
  const navalForcesData = forcesData?.naval || FALLBACK_NAVAL_FORCES;
  const armyForcesData = forcesData?.army || FALLBACK_ARMY_FORCES;

  const totalAircraft = airForcesData.reduce((a: number, c: any) => a + c.total_aircraft, 0);
  const totalVessels = navalForcesData.reduce((a: number, c: any) => a + c.total_vessels, 0);
  const totalTanks = armyForcesData.reduce((a: number, c: any) =>
    a + (c.main_battle_tanks?.reduce((b: number, t: any) => b + t.quantity, 0) || 0), 0);
  const totalPersonnel = armyForcesData.reduce((a: number, c: any) =>
    a + (c.active_personnel || 0) + (c.reserve_personnel || 0), 0);

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-6 font-mono">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="border-b border-slate-800 pb-6">
        <div className="text-cyan-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Strategic Intelligence</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Global Force Inventory</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Comprehensive military inventories for 10 major powers — army, navy, and air force platforms.</p>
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
            <div key={army.country_code} className="px-3 py-2 bg-slate-900/30 border border-slate-800 rounded flex items-center gap-2 hover:border-slate-600 transition-colors">
              <span className="text-lg">{FLAGS[army.country_code] || '🏳️'}</span>
              <div className="text-[8px] text-slate-500 space-x-3">
                <span><b className="text-slate-300">{(army.active_personnel / 1000).toFixed(0)}K</b> troops</span>
                <span><b className="text-slate-300">{air?.combat_aircraft || 0}</b> combat a/c</span>
                <span><b className="text-slate-300">{navy?.total_vessels || 0}</b> ships</span>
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
  <div className="p-4 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
    <span className="text-2xl block mb-2">{icon}</span>
    <span className="text-2xl font-black text-white">{value.toLocaleString()}</span>
    <span className="text-[9px] text-slate-500 font-bold uppercase block mt-1">{label}</span>
  </div>
);
