'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface AirDefenseSystem { name: string; country: string; type: 'sam_long' | 'sam_medium' | 'sam_short' | 'ciws' | 'counter_uas'; range_km: number; altitude_km: number; targets_tracked: number; missiles_per_battery: number; unit_cost_m: number; combat_proven: boolean; description: string; }

const TYPE_COLORS: Record<string, string> = { sam_long: HUD.red, sam_medium: '#ff7a17', sam_short: HUD.amber, ciws: HUD.cyan, counter_uas: HUD.green };
const FLAG: Record<string, string> = { USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', ISR: '🇮🇱', FRA: '🇫🇷', IND: '🇮🇳', GBR: '🇬🇧', DEU: '🇩🇪', NOR: '🇳🇴' };

const FALLBACK_SYSTEMS: AirDefenseSystem[] = [
  { name: 'Patriot PAC-3 MSE', country: 'USA', type: 'sam_long', range_km: 160, altitude_km: 40, targets_tracked: 100, missiles_per_battery: 16, unit_cost_m: 1100, combat_proven: true, description: 'Backbone of US and allied air defense. Proven in Ukraine against ballistic missiles and cruise missiles. $4M per interceptor.' },
  { name: 'S-400 Triumf', country: 'RUS', type: 'sam_long', range_km: 400, altitude_km: 30, targets_tracked: 80, missiles_per_battery: 32, unit_cost_m: 500, combat_proven: false, description: 'Russia\'s premier air defense system. Exported to Turkey (causing NATO rift), India, China. Multiple missile types (40N6, 48N6).' },
  { name: 'Iron Dome', country: 'ISR', type: 'sam_short', range_km: 70, altitude_km: 10, targets_tracked: 200, missiles_per_battery: 20, unit_cost_m: 50, combat_proven: true, description: 'World\'s most combat-proven air defense. 90%+ intercept rate. $50K per Tamir interceptor vs $500-2000 rockets.' },
];

export default function AirDefensePage() {
  const { data: SYSTEMS, loading, error, apiError, isDemoData } = useApiData<AirDefenseSystem[]>('/api/air-defense', FALLBACK_SYSTEMS);
  const [selectedSystem, setSelectedSystem] = useState<AirDefenseSystem | null>(null);
  const maxRange = 600;

  return (
    <PageWrapper title="AIR DEFENSE NETWORKS" subtitle="INTEGRATED AIR & MISSILE DEFENSE SYSTEMS WORLDWIDE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">

        {loading && <div style={{ color: HUD.cyan, fontFamily: 'monospace', fontSize: 11, marginBottom: 8 }} className="animate-pulse font-mono uppercase">SYNCHRONIZING_GLOBAL_SAM_NETWORK...</div>}
        {error && <div style={{ color: HUD.red, fontFamily: 'monospace', fontSize: 11, marginBottom: 8 }} className="font-mono uppercase">NETWORK_LINK_FAILURE: {error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'SYSTEMS TRACKED', value: (SYSTEMS || []).length, color: HUD.red },
            { label: 'COMBAT PROVEN', value: (SYSTEMS || []).filter((s) => s.combat_proven).length, color: HUD.green },
            { label: 'COUNTRIES', value: new Set((SYSTEMS || []).map((s) => s.country)).size, color: HUD.cyan },
          ].map((s) => (
            <div key={s.label} style={{ background: '#191919', border: `1px solid ${HUD.red}15`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
              <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
              <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Range comparison */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ color: HUD.red, fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>RANGE COMPARISON (km)</div>
          {[...(SYSTEMS || [])].sort((a, b) => b.range_km - a.range_km).map((sys) => {
            const pct = Math.min((sys.range_km / maxRange) * 100, 100);
            const isSelected = selectedSystem?.name === sys.name;
            const color = TYPE_COLORS[sys.type];
            return (
              <div key={sys.name} role="button" tabIndex={0} aria-label={`Inspect air defense system ${sys.name}`} onClick={() => setSelectedSystem(isSelected ? null : sys)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedSystem(isSelected ? null : sys); } }} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze rounded-sm" style={{ marginBottom: 4, cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12 }}>{FLAG[sys.country] || ''}</span>
                  <span style={{ color: '#7d8187', fontSize: 11, width: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sys.name}</span>
                  <div style={{ flex: 1, background: '#191919', borderRadius: 3, height: 14, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color + '77', borderRadius: 3 }} />
                  </div>
                  <span style={{ color, fontSize: 11, minWidth: 50, textAlign: 'right' }}>{sys.range_km}km</span>
                  {sys.combat_proven && <span style={{ color: HUD.red, fontSize: 11, marginLeft: 4 }}>⚔</span>}
                </div>
                {isSelected && (
                  <div style={{ background: '#191919', border: `1px solid ${color}33`, borderRadius: 6, padding: 12, marginTop: 4, marginLeft: 20 }}>
                    <div style={{ display: 'flex', gap: 12, fontSize: 11, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span style={{ color: '#7d8187' }}>Alt: <span style={{ color: HUD.cyan }}>{sys.altitude_km}km</span></span>
                      <span style={{ color: '#7d8187' }}>Tracks: <span style={{ color: HUD.amber }}>{sys.targets_tracked}</span></span>
                      <span style={{ color: '#7d8187' }}>Cost: <span style={{ color: HUD.green }}>${sys.unit_cost_m}M</span></span>
                    </div>
                    <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6 }}>{sys.description}</div>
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
