'use client'

import React, { useState } from 'react';

interface Country {
  code: string;
  name: string;
  alliance: string;
  threat_level: string;
  military_strength_rank: number;
}

interface Props { countries: Country[]; }

const ALLIANCE_COLORS: Record<string, string> = {
  NATO: '#3b82f6', CSTO: '#ef4444', 'Non-Aligned': '#6b7280',
  Quad: '#06b6d4', AUKUS: '#a855f7', SCO: '#f97316'
};

// Approximate geographic positions (x, y on 1000x500 SVG)
const POSITIONS: Record<string, { x: number; y: number }> = {
  USA: { x: 180, y: 190 }, CAN: { x: 200, y: 120 }, GBR: { x: 440, y: 135 },
  FRA: { x: 455, y: 175 }, DEU: { x: 480, y: 155 }, POL: { x: 510, y: 150 },
  TUR: { x: 550, y: 195 }, NOR: { x: 475, y: 100 }, ITA: { x: 485, y: 185 },
  ESP: { x: 430, y: 195 }, ROM: { x: 525, y: 170 }, GRC: { x: 520, y: 200 },
  RUS: { x: 630, y: 105 }, BLR: { x: 530, y: 135 },
  CHN: { x: 770, y: 200 }, JPN: { x: 860, y: 185 }, KOR: { x: 835, y: 200 },
  PRK: { x: 830, y: 180 }, TWN: { x: 820, y: 230 },
  IND: { x: 700, y: 260 }, PAK: { x: 670, y: 235 },
  IRN: { x: 620, y: 235 }, IRQ: { x: 585, y: 225 }, ISR: { x: 560, y: 225 },
  SAU: { x: 580, y: 265 }, AUS: { x: 850, y: 395 },
  EGY: { x: 540, y: 250 }, BRA: { x: 280, y: 350 },
  ZAF: { x: 510, y: 405 }, NGA: { x: 460, y: 300 }
};

const REGIONS: { label: string; x: number; y: number }[] = [
  { label: 'NORTH AMERICA', x: 160, y: 80 },
  { label: 'EUROPE', x: 470, y: 85 },
  { label: 'MIDDLE EAST', x: 575, y: 210 },
  { label: 'SOUTH ASIA', x: 685, y: 220 },
  { label: 'EAST ASIA', x: 810, y: 145 },
  { label: 'AFRICA', x: 475, y: 330 },
  { label: 'SOUTH AMERICA', x: 260, y: 310 },
  { label: 'OCEANIA', x: 850, y: 360 }
];

export const PoliticalMap: React.FC<Props> = ({ countries }) => {
  const [hovered, setHovered] = useState<string | null>(null);

  // Group countries by alliance for connection lines
  const allianceGroups: Record<string, Country[]> = {};
  countries.forEach(c => {
    if (!allianceGroups[c.alliance]) allianceGroups[c.alliance] = [];
    allianceGroups[c.alliance].push(c);
  });

  return (
    <div className="w-full bg-canvas border border-hairline rounded-sm overflow-hidden font-mono">
      <div className="p-3 bg-canvas-soft border-b border-hairline">
        <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Strategic Overview</span>
      </div>

      <svg viewBox="0 0 1000 500" className="w-full" style={{ minHeight: 400 }}>
        <rect width="1000" height="500" fill="#050508" />
        {/* Grid */}
        {Array.from({ length: 20 }, (_, i) => (
          <line key={`vg${i}`} x1={i * 50} y1={0} x2={i * 50} y2={500} stroke="#0a0a14" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <line key={`hg${i}`} x1={0} y1={i * 50} x2={1000} y2={i * 50} stroke="#0a0a14" strokeWidth="0.5" />
        ))}

        {/* Region labels */}
        {REGIONS.map(r => (
          <text key={r.label} x={r.x} y={r.y} textAnchor="middle" fill="#1e293b" fontSize="11" fontFamily="monospace" fontWeight="bold">{r.label}</text>
        ))}

        {/* Alliance connection lines */}
        {Object.entries(allianceGroups).map(([alliance, members]) => {
          if (alliance === 'Non-Aligned') return null;
          const color = ALLIANCE_COLORS[alliance] || '#6b7280';
          const lines: JSX.Element[] = [];
          for (let i = 0; i < members.length; i++) {
            for (let j = i + 1; j < members.length; j++) {
              const p1 = POSITIONS[members[i].code];
              const p2 = POSITIONS[members[j].code];
              if (p1 && p2) {
                lines.push(
                  <line key={`${members[i].code}-${members[j].code}`}
                    x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                    stroke={color} strokeWidth="0.3" strokeDasharray="3,6" opacity="0.2" />
                );
              }
            }
          }
          return <g key={alliance}>{lines}</g>;
        })}

        {/* Country dots */}
        {countries.map(c => {
          const pos = POSITIONS[c.code];
          if (!pos) return null;
          const color = ALLIANCE_COLORS[c.alliance] || '#6b7280';
          const size = Math.max(4, 18 - c.military_strength_rank * 0.5);
          const isHovered = hovered === c.code;

          return (
            <g key={c.code}
              onMouseEnter={() => setHovered(c.code)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer">
              {isHovered && (
                <circle cx={pos.x} cy={pos.y} r={size + 6} fill="none" stroke={color} strokeWidth="1" opacity="0.4">
                  <animate attributeName="r" values={`${size + 4};${size + 8};${size + 4}`} dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={pos.x} cy={pos.y} r={size} fill={color} opacity={0.7} stroke={isHovered ? '#fff' : 'none'} strokeWidth="1" />
              <text x={pos.x} y={pos.y - size - 4} textAnchor="middle" fill={isHovered ? '#e2e8f0' : '#475569'} fontSize="11" fontFamily="monospace" fontWeight="bold">
                {c.code}
              </text>
              {isHovered && (
                <g>
                  <rect x={pos.x + size + 8} y={pos.y - 30} width="130" height="55" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="0.5" />
                  <text x={pos.x + size + 14} y={pos.y - 16} fill="#e2e8f0" fontSize="11" fontFamily="monospace" fontWeight="bold">{c.name}</text>
                  <text x={pos.x + size + 14} y={pos.y - 4} fill={color} fontSize="11" fontFamily="monospace">{c.alliance}</text>
                  <text x={pos.x + size + 14} y={pos.y + 8} fill="#64748b" fontSize="11" fontFamily="monospace">Strength Rank: #{c.military_strength_rank}</text>
                  <text x={pos.x + size + 14} y={pos.y + 20} fill={c.threat_level === 'HIGH' || c.threat_level === 'SEVERE' ? '#ef4444' : c.threat_level === 'ELEVATED' ? '#eab308' : '#22c55e'} fontSize="11" fontFamily="monospace">Threat: {c.threat_level}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="p-3 border-t border-hairline flex items-center gap-4 flex-wrap">
        {Object.entries(ALLIANCE_COLORS).map(([name, color]) => (
          <div key={name} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-[11px] text-body-mid font-normal">{name}</span>
          </div>
        ))}
        <span className="text-[11px] text-slate-700 ml-auto">Dot size = military strength rank (larger = stronger)</span>
      </div>
    </div>
  );
};
