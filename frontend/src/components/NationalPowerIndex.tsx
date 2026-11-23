'use client';

import React, { useState } from 'react';

interface CountryPower {
  code: string;
  name: string;
  scores: {
    military: number;
    economic: number;
    diplomatic: number;
    informational: number;
    technological: number;
    geographic: number;
  };
}

interface NationalPowerIndexProps {
  countries: CountryPower[];
}

const DIMENSIONS = ['military', 'economic', 'diplomatic', 'informational', 'technological', 'geographic'] as const;
const DIMENSION_LABELS = ['Military', 'Economic', 'Diplomatic', 'Informational', 'Technological', 'Geographic'];
const OVERLAY_COLORS = ['#00ff41', '#ffbf00', '#00e5ff'];
const OVERLAY_FILLS = ['rgba(0,255,65,0.15)', 'rgba(255,191,0,0.15)', 'rgba(0,229,255,0.15)'];

export default function NationalPowerIndex({ countries }: NationalPowerIndexProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [hoverInfo, setHoverInfo] = useState<{ dim: string; country: string; value: number; x: number; y: number } | null>(null);

  const toggleCountry = (code: string) => {
    setSelected((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 3) return prev;
      return [...prev, code];
    });
  };

  const cx = 200;
  const cy = 200;
  const radius = 150;
  const levels = 5;

  const angleStep = (2 * Math.PI) / 6;
  const startAngle = -Math.PI / 2;

  const getPoint = (dimIndex: number, value: number) => {
    const angle = startAngle + dimIndex * angleStep;
    const r = (value / 100) * radius;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const getLabelPoint = (dimIndex: number) => {
    const angle = startAngle + dimIndex * angleStep;
    const r = radius + 25;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const selectedCountries = countries.filter((c) => selected.includes(c.code));

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Country selector */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: '#00ff41', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 2 }}>
          Select up to 3 countries to compare
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {countries.map((c) => {
            const idx = selected.indexOf(c.code);
            const isSelected = idx !== -1;
            return (
              <button
                key={c.code}
                onClick={() => toggleCountry(c.code)}
                style={{
                  background: isSelected ? OVERLAY_COLORS[idx] + '22' : '#191919',
                  border: `1px solid ${isSelected ? OVERLAY_COLORS[idx] : '#212327'}`,
                  color: isSelected ? OVERLAY_COLORS[idx] : '#7d8187',
                  padding: '4px 12px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontFamily: 'monospace',
                  transition: 'all 0.2s',
                }}
              >
                {c.code} — {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Radar chart */}
      <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
        <svg width={400} height={400} viewBox="0 0 400 400">
          {/* Grid levels */}
          {Array.from({ length: levels }, (_, lvl) => {
            const r = ((lvl + 1) / levels) * radius;
            const points = Array.from({ length: 6 }, (_, i) => {
              const angle = startAngle + i * angleStep;
              return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
            }).join(' ');
            return (
              <polygon
                key={lvl}
                points={points}
                fill="none"
                stroke="#00ff4120"
                strokeWidth={1}
              />
            );
          })}

          {/* Axes */}
          {DIMENSIONS.map((_, i) => {
            const pt = getPoint(i, 100);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={pt.x}
                y2={pt.y}
                stroke="#00ff4120"
                strokeWidth={1}
              />
            );
          })}

          {/* Scale labels */}
          {Array.from({ length: levels }, (_, lvl) => {
            const val = ((lvl + 1) / levels) * 100;
            const pt = getPoint(0, val);
            return (
              <text
                key={lvl}
                x={pt.x + 5}
                y={pt.y - 3}
                fill="#7d8187"
                fontSize={9}
                fontFamily="monospace"
              >
                {val}
              </text>
            );
          })}

          {/* Dimension labels */}
          {DIMENSION_LABELS.map((label, i) => {
            const pt = getLabelPoint(i);
            let anchor: string = 'middle';
            if (pt.x < cx - 10) anchor = 'end';
            else if (pt.x > cx + 10) anchor = 'start';
            return (
              <text
                key={i}
                x={pt.x}
                y={pt.y}
                fill="#00ff41"
                fontSize={11}
                fontFamily="monospace"
                textAnchor={anchor as 'start' | 'middle' | 'end'}
                dominantBaseline="middle"
              >
                {label.toUpperCase()}
              </text>
            );
          })}

          {/* Country polygons */}
          {selectedCountries.map((country, ci) => {
            const points = DIMENSIONS.map((dim, i) => {
              const pt = getPoint(i, country.scores[dim]);
              return `${pt.x},${pt.y}`;
            }).join(' ');
            return (
              <polygon
                key={country.code}
                points={points}
                fill={OVERLAY_FILLS[ci]}
                stroke={OVERLAY_COLORS[ci]}
                strokeWidth={2}
                style={{ transition: 'all 0.3s ease' }}
              />
            );
          })}

          {/* Data points with hover */}
          {selectedCountries.map((country, ci) =>
            DIMENSIONS.map((dim, i) => {
              const pt = getPoint(i, country.scores[dim]);
              return (
                <circle
                  key={`${country.code}-${dim}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={4}
                  fill={OVERLAY_COLORS[ci]}
                  stroke="#0a0a0a"
                  strokeWidth={2}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoverInfo({ dim: DIMENSION_LABELS[i], country: country.name, value: country.scores[dim], x: pt.x, y: pt.y })}
                  onMouseLeave={() => setHoverInfo(null)}
                />
              );
            })
          )}
        </svg>

        {/* Hover tooltip */}
        {hoverInfo && (
          <div
            style={{
              position: 'absolute',
              left: hoverInfo.x + 20,
              top: hoverInfo.y - 20,
              background: '#191919',
              border: '1px solid #00ff41',
              borderRadius: 4,
              padding: '6px 10px',
              color: '#00ff41',
              fontSize: 11,
              fontFamily: 'monospace',
              pointerEvents: 'none',
              zIndex: 10,
              whiteSpace: 'nowrap',
            }}
          >
            <div style={{ fontWeight: 'bold' }}>{hoverInfo.country}</div>
            <div>{hoverInfo.dim}: {hoverInfo.value}/100</div>
          </div>
        )}
      </div>

      {/* Legend */}
      {selectedCountries.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
          {selectedCountries.map((c, i) => (
            <div key={c.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 12, height: 12, borderRadius: 2, background: OVERLAY_COLORS[i] }} />
              <span style={{ color: OVERLAY_COLORS[i], fontSize: 12, fontFamily: 'monospace' }}>
                {c.code} — {c.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
