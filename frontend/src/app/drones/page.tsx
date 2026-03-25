'use client';

import React, { useState, useMemo } from 'react';

interface Drone {
  name: string;
  country: string;
  type: 'ucav' | 'isr' | 'loitering_munition' | 'swarm' | 'stealth';
  max_range_km: number;
  endurance_hrs: number;
  payload_kg: number;
  weapons: string[];
  unit_cost_m: number;
  combat_proven: boolean;
  description: string;
}

const TYPE_COLORS: Record<string, string> = { ucav: '#ff0040', isr: '#00e5ff', loitering_munition: '#ffbf00', swarm: '#aa66ff', stealth: '#00ff41' };
const FLAG: Record<string, string> = { USA: '🇺🇸', CHN: '🇨🇳', TUR: '🇹🇷', ISR: '🇮🇱', IRN: '🇮🇷', IND: '🇮🇳', AUS: '🇦🇺', GBR: '🇬🇧' };

const DRONES: Drone[] = [
  { name: 'MQ-9B SkyGuardian', country: 'USA', type: 'ucav', max_range_km: 6500, endurance_hrs: 40, payload_kg: 2177, weapons: ['Hellfire', 'GBU-38 JDAM', 'GBU-12 Paveway', 'AIM-92 Stinger'], unit_cost_m: 32, combat_proven: true, description: 'Next-gen Reaper. NATO interoperable. Maritime patrol and precision strike.' },
  { name: 'XQ-58A Valkyrie', country: 'USA', type: 'stealth', max_range_km: 5556, endurance_hrs: 6, payload_kg: 272, weapons: ['SDB (internal bay)', 'AIM-120 (planned)'], unit_cost_m: 4, combat_proven: false, description: 'Loyal Wingman UCAV. Low-cost attritable. Works alongside F-35.' },
  { name: 'MQ-25 Stingray', country: 'USA', type: 'isr', max_range_km: 930, endurance_hrs: 8, payload_kg: 6800, weapons: ['Aerial refueling probe (tanker)'], unit_cost_m: 100, combat_proven: false, description: 'Navy carrier-based tanker drone. Extends F/A-18E/F and F-35C range by 700km.' },
  { name: 'RQ-170 Sentinel', country: 'USA', type: 'stealth', max_range_km: 2000, endurance_hrs: 12, payload_kg: 0, weapons: ['ISR only'], unit_cost_m: 6, combat_proven: true, description: 'Stealth ISR drone. Flew over Bin Laden compound. One captured by Iran in 2011.' },
  { name: 'Bayraktar TB2', country: 'TUR', type: 'ucav', max_range_km: 300, endurance_hrs: 27, payload_kg: 150, weapons: ['MAM-L', 'MAM-C', 'Roketsan BOZOK'], unit_cost_m: 5, combat_proven: true, description: 'Revolutionized drone warfare. Combat proven in Libya, Syria, Ukraine, Nagorno-Karabakh.' },
  { name: 'Bayraktar Akinci', country: 'TUR', type: 'ucav', max_range_km: 600, endurance_hrs: 24, payload_kg: 1350, weapons: ['SOM-J cruise missile', 'MAM-T', 'Mk 82 bomb', 'ASELSAN missiles'], unit_cost_m: 15, combat_proven: false, description: 'Heavy-class twin-engine UCAV. Can carry cruise missiles. Turkey\'s MALE-class UAV.' },
  { name: 'Harop', country: 'ISR', type: 'loitering_munition', max_range_km: 1000, endurance_hrs: 6, payload_kg: 23, weapons: ['23kg high-explosive warhead'], unit_cost_m: 0.5, combat_proven: true, description: 'Fire-and-forget loitering munition. Used by Azerbaijan in Nagorno-Karabakh. Anti-radar role.' },
  { name: 'Hermes 900 StarLiner', country: 'ISR', type: 'isr', max_range_km: 350, endurance_hrs: 36, payload_kg: 350, weapons: ['Spike ATGM', 'Lahat LGB'], unit_cost_m: 10, combat_proven: true, description: 'Israeli medium-altitude ISR/strike. Used extensively over Gaza. Civil airspace certified.' },
  { name: 'Shahed-136', country: 'IRN', type: 'loitering_munition', max_range_km: 2500, endurance_hrs: 4, payload_kg: 40, weapons: ['40kg warhead'], unit_cost_m: 0.02, combat_proven: true, description: 'Delta-wing one-way attack drone. Mass-produced. Used by Russia against Ukraine. $20,000 unit cost.' },
  { name: 'CH-5 Rainbow', country: 'CHN', type: 'ucav', max_range_km: 2400, endurance_hrs: 60, payload_kg: 480, weapons: ['AR-1 missile', 'FT-9 GPS bomb', 'TL-2 LGB'], unit_cost_m: 8, combat_proven: false, description: 'Chinese Reaper equivalent. Exported to Saudi Arabia, UAE, Pakistan, Iraq. Cost-effective MALE.' },
  { name: 'GJ-11 Sharp Sword', country: 'CHN', type: 'stealth', max_range_km: 4000, endurance_hrs: 8, payload_kg: 2000, weapons: ['Internal weapons bay', 'Precision-guided munitions'], unit_cost_m: 20, combat_proven: false, description: 'Chinese stealth UCAV. Flying wing design. Seen on Fujian carrier. Carrier-capable.' },
  { name: 'Wing Loong-10', country: 'CHN', type: 'ucav', max_range_km: 7000, endurance_hrs: 20, payload_kg: 400, weapons: ['PGMs', 'AR-series missiles'], unit_cost_m: 5, combat_proven: false, description: 'Updated Chinese UCAV for export. Competes with MQ-9 at fraction of cost.' },
  { name: 'Tapas BH-201', country: 'IND', type: 'isr', max_range_km: 250, endurance_hrs: 18, payload_kg: 350, weapons: ['Helina ATGM (planned)', 'ISR payloads'], unit_cost_m: 8, combat_proven: false, description: 'Indian MALE UAV under development. DRDO project. Alternative to MQ-9 purchase.' },
  { name: 'MQ-28 Ghost Bat', country: 'AUS', type: 'stealth', max_range_km: 3700, endurance_hrs: 6, payload_kg: 250, weapons: ['Internal payload bay', 'ISR sensors'], unit_cost_m: 10, combat_proven: false, description: 'Boeing Loyal Wingman for RAAF. AI-powered teaming with manned fighters.' },
  { name: 'Switchblade 600', country: 'USA', type: 'loitering_munition', max_range_km: 80, endurance_hrs: 0.7, payload_kg: 15, weapons: ['Anti-armor warhead (Javelin-class)'], unit_cost_m: 0.06, combat_proven: true, description: 'Tube-launched loitering munition. Used by Ukraine. Javelin-class warhead vs armor.' },
];

export default function DroneSwarmPage() {
  const [filterType, setFilterType] = useState('');
  const [selectedDrone, setSelectedDrone] = useState<Drone | null>(null);
  const filtered = useMemo(() => filterType ? DRONES.filter((d) => d.type === filterType) : DRONES, [filterType]);

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#00e5ff', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>UNMANNED COMBAT SYSTEMS</h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>Global drone arsenals—UCAVs, loitering munitions, stealth, and swarm systems</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'SYSTEMS TRACKED', value: DRONES.length, color: '#00e5ff' },
          { label: 'COMBAT PROVEN', value: DRONES.filter((d) => d.combat_proven).length, color: '#ff0040' },
          { label: 'STEALTH CLASS', value: DRONES.filter((d) => d.type === 'stealth').length, color: '#00ff41' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#111', border: '1px solid #00e5ff15', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 16 }}>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ background: '#111', color: '#00e5ff', border: '1px solid #00e5ff33', borderRadius: 4, padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer' }}>
          <option value="">All Types</option>
          {Object.keys(TYPE_COLORS).map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 12 }}>
        {filtered.map((drone) => {
          const isSelected = selectedDrone?.name === drone.name;
          const color = TYPE_COLORS[drone.type];
          return (
            <div key={drone.name} onClick={() => setSelectedDrone(isSelected ? null : drone)} style={{ background: '#111', border: `1px solid ${color}33`, borderRadius: 8, padding: 16, cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 16 }}>{FLAG[drone.country] || ''}</span>
                  <span style={{ color: '#e0e0e0', fontSize: 13, fontWeight: 'bold' }}>{drone.name}</span>
                </div>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <span style={{ background: color + '22', color, padding: '1px 6px', borderRadius: 3, fontSize: 8, textTransform: 'uppercase' }}>{drone.type.replace('_', ' ')}</span>
                  {drone.combat_proven && <span style={{ color: '#ff0040', fontSize: 8 }}>⚔ PROVEN</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 10, color: '#888', marginBottom: 6 }}>
                <span>Range: <span style={{ color: '#00e5ff' }}>{drone.max_range_km}km</span></span>
                <span>Endurance: <span style={{ color: '#ffbf00' }}>{drone.endurance_hrs}h</span></span>
                <span>Cost: <span style={{ color: '#00ff41' }}>${drone.unit_cost_m}M</span></span>
              </div>
              {isSelected && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: '#888', fontSize: 11, lineHeight: 1.6, marginBottom: 8 }}>{drone.description}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {drone.weapons.map((w) => <span key={w} style={{ background: color + '15', color, padding: '2px 6px', borderRadius: 3, fontSize: 9 }}>{w}</span>)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
