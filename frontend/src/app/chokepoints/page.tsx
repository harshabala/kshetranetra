'use client';

import React, { useState } from 'react';

interface Chokepoint { name: string; location: string; daily_traffic_vessels: number; oil_flow_mbpd: number; width_km: number; controlling_powers: string[]; threats: string[]; strategic_importance: string; }

const CHOKEPOINTS: Chokepoint[] = [
  { name: 'Strait of Hormuz', location: 'Persian Gulf → Arabian Sea', daily_traffic_vessels: 80, oil_flow_mbpd: 21, width_km: 54, controlling_powers: ['IRN', 'OMN'], threats: ['Iranian IRGC fast boats', 'Mine warfare', 'Anti-ship missiles', 'Drone swarms'], strategic_importance: '21% of global oil supply. Closure would cause global energy crisis. US 5th Fleet operates here.' },
  { name: 'Strait of Malacca', location: 'Indian Ocean → South China Sea', daily_traffic_vessels: 200, oil_flow_mbpd: 16, width_km: 2.8, controlling_powers: ['SGP', 'MYS', 'IDN'], threats: ['Piracy', 'Chinese naval expansion', 'Terrorism', 'congestion'], strategic_importance: 'Shortest sea route between Indian and Pacific Oceans. 25% of global trade. China\'s "Malacca Dilemma."' },
  { name: 'Suez Canal', location: 'Mediterranean → Red Sea', daily_traffic_vessels: 55, oil_flow_mbpd: 5.5, width_km: 0.3, controlling_powers: ['EGY'], threats: ['Houthi Red Sea attacks', 'Terrorist attack', 'Blockage (Ever Given 2021)'], strategic_importance: '12% of global trade. Alternative is 10-day detour around Africa. Houthi attacks diverted 50%+ of traffic in 2024.' },
  { name: 'Bab el-Mandeb', location: 'Red Sea → Gulf of Aden', daily_traffic_vessels: 55, oil_flow_mbpd: 6.2, width_km: 29, controlling_powers: ['DJI', 'YEM', 'ERI'], threats: ['Houthi anti-ship missiles', 'Drone attacks', 'Piracy', 'Naval mines'], strategic_importance: 'Gateway to Suez Canal. Houthi attacks in 2023-24 disrupted global shipping. US/UK conducted strikes.' },
  { name: 'South China Sea', location: 'Pacific Ocean', daily_traffic_vessels: 300, oil_flow_mbpd: 14, width_km: 1000, controlling_powers: ['CHN (claimed)', 'PHL', 'VNM', 'MYS', 'BRN', 'TWN'], threats: ['Chinese militarized islands', 'PLA Navy patrols', 'Gray zone operations', 'EEZ disputes'], strategic_importance: '$3.4T in trade annually. Chinese artificial islands with runways and missile batteries. US FONOPS challenge claims.' },
  { name: 'Taiwan Strait', location: 'East China Sea → South China Sea', daily_traffic_vessels: 150, oil_flow_mbpd: 5, width_km: 130, controlling_powers: ['TWN', 'CHN (claimed)'], threats: ['PLA military pressure', 'Blockade scenario', 'Missile tests'], strategic_importance: 'Semiconductor supply chain (TSMC). Chinese reunification threat. US strategic ambiguity policy.' },
  { name: 'Danish Straits', location: 'North Sea → Baltic Sea', daily_traffic_vessels: 120, oil_flow_mbpd: 3.2, width_km: 4, controlling_powers: ['DNK', 'SWE'], threats: ['Russian submarine activity', 'Sabotage (Nord Stream)', 'Hybrid warfare'], strategic_importance: 'Only access to Baltic Sea for Russian Navy. NATO now controls both sides with Finland and Sweden joining.' },
  { name: 'Panama Canal', location: 'Atlantic → Pacific', daily_traffic_vessels: 40, oil_flow_mbpd: 0.9, width_km: 0.2, controlling_powers: ['PAN'], threats: ['Drought (2023-24 restrictions)', 'Chinese influence', 'Climate change'], strategic_importance: 'US strategic interest since 1903. Drought reduced daily transits from 40 to 22 in 2024. Alternative to Suez for Asia-US trade.' },
];

export default function ChokepointsPage() {
  const [selectedChoke, setSelectedChoke] = useState<Chokepoint | null>(null);
  const maxOil = 21;

  return (
    <div style={{ background: '#000d1a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#0088ff', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>MARITIME CHOKEPOINTS</h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>Strategic maritime passages and their vulnerabilities</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'CHOKEPOINTS', value: CHOKEPOINTS.length, color: '#0088ff' },
          { label: 'TOTAL OIL FLOW', value: `${CHOKEPOINTS.reduce((s, c) => s + c.oil_flow_mbpd, 0).toFixed(1)} mbpd`, color: '#ff8800' },
          { label: 'DAILY VESSELS', value: CHOKEPOINTS.reduce((s, c) => s + c.daily_traffic_vessels, 0).toLocaleString(), color: '#00ff41' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#001a33', border: '1px solid #0088ff15', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 20, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {CHOKEPOINTS.map((choke) => {
          const isSelected = selectedChoke?.name === choke.name;
          const oilPct = (choke.oil_flow_mbpd / maxOil) * 100;
          return (
            <div key={choke.name} onClick={() => setSelectedChoke(isSelected ? null : choke)} style={{ background: '#001a33', border: '1px solid #0088ff22', borderRadius: 8, padding: 16, cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ color: '#e0e0e0', fontSize: 14, fontWeight: 'bold' }}>⚓ {choke.name}</span>
                <span style={{ color: '#888', fontSize: 10 }}>{choke.location}</span>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 10, color: '#888', marginBottom: 6 }}>
                <span>Oil: <span style={{ color: '#ff8800' }}>{choke.oil_flow_mbpd} mbpd</span></span>
                <span>Vessels: <span style={{ color: '#00e5ff' }}>{choke.daily_traffic_vessels}/day</span></span>
                <span>Width: <span style={{ color: '#ffbf00' }}>{choke.width_km} km</span></span>
              </div>
              <div style={{ background: '#000d1a', borderRadius: 3, height: 6, overflow: 'hidden' }}>
                <div style={{ width: `${oilPct}%`, height: '100%', background: '#ff880088', borderRadius: 3 }} />
              </div>
              {isSelected && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: '#ff0040', fontSize: 9, letterSpacing: 1, marginBottom: 4 }}>THREATS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                    {choke.threats.map((t) => <span key={t} style={{ background: '#ff004011', color: '#ff0040', padding: '2px 6px', borderRadius: 3, fontSize: 9 }}>{t}</span>)}
                  </div>
                  <div style={{ color: '#888', fontSize: 11, lineHeight: 1.6 }}>{choke.strategic_importance}</div>
                  <div style={{ color: '#555', fontSize: 10, marginTop: 6 }}>Controlling: <span style={{ color: '#00ff41' }}>{choke.controlling_powers.join(', ')}</span></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
