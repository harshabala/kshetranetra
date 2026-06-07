'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Drone {
  name: string;
  country_code: string;
  type: 'ucav' | 'isr' | 'loitering_munition' | 'swarm' | 'stealth';
  max_range_km: number;
  endurance_hrs: number;
  payload_kg: number;
  weapons: string[];
  unit_cost_m: number;
  combat_proven: boolean;
  description: string;
}

const TYPE_COLORS: Record<string, string> = { 
  ucav: HUD.red, 
  isr: HUD.cyan, 
  loitering_munition: HUD.amber, 
  swarm: '#aa66ff', 
  stealth: HUD.green 
};

const FLAG: Record<string, string> = { 
  USA: '🇺🇸', CHN: '🇨🇳', TUR: '🇹🇷', ISR: '🇮🇱', IRN: '🇮🇷', 
  IND: '🇮🇳', AUS: '🇦🇺', GBR: '🇬🇧', RUS: '🇷🇺' 
};

export default function DroneSwarmPage() {
  const { data: drones, loading, error, apiError, isDemoData } = useApiData<Drone[]>('/api/uavs', []);
  const [filterType, setFilterType] = useState('');
  const [selectedDroneName, setSelectedDroneName] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!drones) return [];
    return filterType ? drones.filter((d) => d.type === filterType) : drones;
  }, [drones, filterType]);

  const stats = useMemo(() => {
    if (!drones) return { total: 0, proven: 0, stealth: 0 };
    return {
      total: drones.length,
      proven: drones.filter(d => d.combat_proven).length,
      stealth: drones.filter(d => d.type === 'stealth').length
    };
  }, [drones]);

  return (
    <PageWrapper title="UNMANNED COMBAT SYSTEMS" subtitle="GLOBAL DRONE ARSENALS // UCAVs, ISR, LOITERING MUNITIONS & STEALTH SYSTEMS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">CALIBRATING_DRONE_NETWORK...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">UAV_COMM_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-canvas-card border border-accent-twilight/15 rounded-sm p-6 text-center">
            <div className="text-body-mid text-[10px] font-normal tracking-caption-mono-sm uppercase font-mono mb-2">SYSTEMS_TRACKED</div>
            <div className="text-accent-twilight text-3xl font-normal font-mono italic tracking-tighter">{stats.total}</div>
          </div>
          <div className="bg-canvas-card border border-hostile/15 rounded-sm p-6 text-center">
            <div className="text-body-mid text-[10px] font-normal tracking-caption-mono-sm uppercase font-mono mb-2">COMBAT_PROVEN</div>
            <div className="text-hostile text-3xl font-normal font-mono italic tracking-tighter">{stats.proven}</div>
          </div>
          <div className="bg-canvas-card border border-accent-breeze/15 rounded-sm p-6 text-center">
            <div className="text-body-mid text-[10px] font-normal tracking-caption-mono-sm uppercase font-mono mb-2">STEALTH_CLASS</div>
            <div className="text-ink text-3xl font-normal font-mono italic tracking-tighter">{stats.stealth}</div>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)} 
            className="bg-canvas-card text-accent-twilight border border-accent-twilight/30 rounded-sm px-4 py-2 font-mono text-xs cursor-pointer outline-none focus:ring-1 focus:ring-accent-twilight/50 uppercase font-normal"
          >
            <option value="">ALL_SYSTEM_TYPES</option>
            {Object.keys(TYPE_COLORS).map((t) => (
              <option key={t} value={t}>{t.replace('_', ' ').toUpperCase()}</option>
            ))}
          </select>
          <div className="text-[10px] text-body-mid font-mono font-normal tracking-caption-mono-sm">DRONE_SWARM_INDEX_V4.2</div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((drone) => {
            const isSelected = selectedDroneName === drone.name;
            const color = TYPE_COLORS[drone.type] || '#888';
            return (
              <div 
                key={drone.name} 
                onClick={() => setSelectedDroneName(isSelected ? null : drone.name)} 
                className="bg-canvas-card border rounded-sm p-6 cursor-pointer group transition-all relative overflow-hidden"
                style={{ borderColor: `${color}33` }}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{FLAG[drone.country_code] || '🏳️'}</span>
                    <div>
                      <span className="text-ink text-sm font-normal font-mono uppercase italic tracking-tight block">{drone.name}</span>
                      <span className="text-[9px] text-body-mid font-mono font-normal">{drone.country_code}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span 
                      className="px-2 py-0.5 rounded text-[8px] font-normal uppercase font-mono tracking-tighter"
                      style={{ background: `${color}22`, color: color, border: `1px solid ${color}44` }}
                    >
                      {drone.type.replace('_', ' ')}
                    </span>
                    {drone.combat_proven && (
                      <span className="text-hostile text-[8px] font-normal font-mono animate-pulse">⚔ COMBAT_PROVEN</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="flex flex-col">
                    <span className="text-[8px] text-body-mid font-mono font-normal uppercase mb-1">RANGE</span>
                    <span className="text-accent-twilight text-xs font-normal font-mono italic">{drone.max_range_km}KM</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] text-body-mid font-mono font-normal uppercase mb-1">ENDUR</span>
                    <span className="text-accent-sunset text-xs font-normal font-mono italic">{drone.endurance_hrs}H</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] text-body-mid font-mono font-normal uppercase mb-1">COST</span>
                    <span className="text-ink text-xs font-normal font-mono italic">${drone.unit_cost_m}M</span>
                  </div>
                </div>

                {isSelected && (
                  <div className="mt-6 pt-6 border-t border-hairline animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="text-body text-[11px] leading-relaxed font-mono italic mb-4 normal-case">
                      {drone.description}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {drone.weapons.map((w) => (
                        <span 
                          key={w} 
                          className="px-2 py-1 rounded text-[9px] font-normal font-mono uppercase tracking-tight"
                          style={{ background: `${color}15`, color: color, border: `1px solid ${color}22` }}
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PageWrapper>
  );
}
