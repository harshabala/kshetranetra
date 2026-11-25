'use client';

import React, { useState } from 'react';

const STAT_CARDS = [
  {
    label: 'ACTIVE CONFLICTS',
    value: 32,
    color: '#ff0040',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>,
  },
  {
    label: 'NUCLEAR POWERS',
    value: 9,
    color: '#ffbf00',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M12 2a10 10 0 0 1 8.66 5l-4.33 2.5A5 5 0 0 0 12 7V2Z"/><path d="M20.66 17a10 10 0 0 1-17.32 0l4.33-2.5a5 5 0 0 0 8.66 0l4.33 2.5Z"/><path d="M3.34 7A10 10 0 0 1 12 2v5a5 5 0 0 0-4.33 2.5L3.34 7Z"/></svg>,
  },
  {
    label: 'FLASHPOINTS',
    value: 18,
    color: '#ff7a17',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
  },
  {
    label: 'CYBER THREATS',
    value: 147,
    color: '#00e5ff',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  },
];

const HOTSPOTS = [
  { x: 200, y: 60, label: 'Ukraine', color: '#ff0040', risk: 9 },
  { x: 280, y: 80, label: 'Taiwan Strait', color: '#ff0040', risk: 8 },
  { x: 240, y: 95, label: 'Kashmir', color: '#ffbf00', risk: 7 },
  { x: 200, y: 100, label: 'Persian Gulf', color: '#ffbf00', risk: 7 },
  { x: 190, y: 85, label: 'Syria', color: '#ff7a17', risk: 6 },
  { x: 160, y: 120, label: 'Sahel', color: '#ff7a17', risk: 6 },
  { x: 200, y: 90, label: 'Gaza', color: '#ff0040', risk: 9 },
  { x: 305, y: 80, label: 'Korean DMZ', color: '#ffbf00', risk: 7 },
];

const TOP_FLASHPOINTS = [
  { name: 'Taiwan Strait', risk: 'CRITICAL', color: '#ff0040' },
  { name: 'Ukraine-Russia', risk: 'CRITICAL', color: '#ff0040' },
  { name: 'Gaza Strip', risk: 'CRITICAL', color: '#ff0040' },
  { name: 'Kashmir LOC', risk: 'HIGH', color: '#ffbf00' },
  { name: 'South China Sea', risk: 'HIGH', color: '#ffbf00' },
];

const DEFENSE_BUDGETS = [
  { country: 'USA', budget: 886, color: '#00ff41' },
  { country: 'China', budget: 296, color: '#00e5ff' },
  { country: 'Russia', budget: 109, color: '#ff0040' },
  { country: 'India', budget: 75, color: '#ffbf00' },
  { country: 'UK', budget: 68, color: '#aa66ff' },
];

const EVENTS = [
  { title: 'Houthi Red Sea Attack', date: '2025-03-22', severity: 'HIGH' },
  { title: 'PLA Navy Taiwan Encirclement Drill', date: '2025-03-20', severity: 'CRITICAL' },
  { title: 'NATO Arctic Exercise Begins', date: '2025-03-18', severity: 'MEDIUM' },
  { title: 'Iran Enrichment 90% Detected', date: '2025-03-15', severity: 'CRITICAL' },
  { title: 'India Tests Agni-P MaRV', date: '2025-03-12', severity: 'MEDIUM' },
];

const SEVERITY_COLORS: Record<string, string> = { CRITICAL: '#ff0040', HIGH: '#ffbf00', MEDIUM: '#00e5ff', LOW: '#00ff41' };

export default function WarDashboard() {
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);
  const maxBudget = DEFENSE_BUDGETS[0].budget;

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Top row: StatCards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        {STAT_CARDS.map((card) => (
          <div key={card.label} style={{
            background: '#191919',
            border: `1px solid ${card.color}33`,
            borderRadius: 8,
            padding: 20,
            textAlign: 'center',
            transition: 'border-color 0.3s',
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', color: card.color }}>{card.icon}</div>
            <div style={{ color: card.color, fontSize: 32, fontWeight: 'bold', margin: '8px 0' }}>{card.value}</div>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Middle row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Mini world map */}
        <div style={{ background: '#191919', border: '1px solid #ffffff10', borderRadius: 8, padding: 16 }}>
          <div style={{ color: '#00ff41', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>GLOBAL THREAT MAP</div>
          <svg width="100%" viewBox="0 0 400 200" style={{ display: 'block' }}>
            {/* Simplified continents */}
            <rect x="40" y="30" width="80" height="90" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="60" y="120" width="40" height="60" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="150" y="20" width="60" height="80" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="145" y="90" width="55" height="80" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="220" y="30" width="100" height="100" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="340" y="50" width="50" height="60" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            <rect x="340" y="120" width="40" height="50" rx="6" fill="#0a1a0a" stroke="#00ff4115" />
            {/* Hotspots */}
            {HOTSPOTS.map((h) => (
              <g key={h.label}>
                <circle
                  cx={h.x}
                  cy={h.y}
                  r={hoveredHotspot === h.label ? 8 : 5}
                  fill={h.color}
                  opacity={0.8}
                  style={{ cursor: 'pointer', transition: 'r 0.2s' }}
                  onMouseEnter={() => setHoveredHotspot(h.label)}
                  onMouseLeave={() => setHoveredHotspot(null)}
                />
                <circle cx={h.x} cy={h.y} r={12} fill="none" stroke={h.color} strokeWidth={1} opacity={0.3}>
                  <animate attributeName="r" from="8" to="18" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.4" to="0" dur="2s" repeatCount="indefinite" />
                </circle>
                {hoveredHotspot === h.label && (
                  <text x={h.x} y={h.y - 14} textAnchor="middle" fill={h.color} fontSize="11" fontFamily="monospace">
                    {h.label} [RISK: {h.risk}]
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>

        {/* Top flashpoints */}
        <div style={{ background: '#191919', border: '1px solid #ffffff10', borderRadius: 8, padding: 16 }}>
          <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>TOP 5 FLASHPOINTS</div>
          {TOP_FLASHPOINTS.map((fp, i) => (
            <div key={fp.name} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: i < 4 ? '1px solid #ffffff08' : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#7d8187', fontSize: 12 }}>#{i + 1}</span>
                <span style={{ color: '#dadbdf', fontSize: 13 }}>{fp.name}</span>
              </div>
              <span style={{
                background: fp.color + '22',
                color: fp.color,
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 'bold',
                letterSpacing: 1,
              }}>{fp.risk}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Defense budgets */}
        <div style={{ background: '#191919', border: '1px solid #ffffff10', borderRadius: 8, padding: 16 }}>
          <div style={{ color: '#ffbf00', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>DEFENSE BUDGET TOP 5 ($B)</div>
          {DEFENSE_BUDGETS.map((b) => (
            <div key={b.country} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <span style={{ color: '#7d8187', fontSize: 12, minWidth: 50 }}>{b.country}</span>
              <div style={{ flex: 1, background: '#0a0a0a', borderRadius: 4, height: 16, overflow: 'hidden' }}>
                <div style={{
                  width: `${(b.budget / maxBudget) * 100}%`,
                  height: '100%',
                  background: b.color,
                  borderRadius: 4,
                  transition: 'width 0.5s',
                }} />
              </div>
              <span style={{ color: b.color, fontSize: 12, minWidth: 40, textAlign: 'right' }}>${b.budget}B</span>
            </div>
          ))}
        </div>

        {/* Events */}
        <div style={{ background: '#191919', border: '1px solid #ffffff10', borderRadius: 8, padding: 16 }}>
          <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>LATEST GEOPOLITICAL EVENTS</div>
          {EVENTS.map((ev, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '8px 0', borderBottom: i < 4 ? '1px solid #ffffff08' : 'none',
            }}>
              <div>
                <div style={{ color: '#dadbdf', fontSize: 12 }}>{ev.title}</div>
                <div style={{ color: '#7d8187', fontSize: 11, marginTop: 2 }}>{ev.date}</div>
              </div>
              <span style={{
                background: (SEVERITY_COLORS[ev.severity] || '#7d8187') + '22',
                color: SEVERITY_COLORS[ev.severity] || '#7d8187',
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 'bold',
                letterSpacing: 1,
              }}>{ev.severity}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
