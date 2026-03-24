'use client'

import React, { useState } from 'react';

interface Feature { lat: number; lng: number; type: string; label: string; }
interface Props { features: Feature[]; center: { lat: number; lng: number }; zoom: number; }

const TYPE_COLORS: Record<string, string> = {
  base: '#22c55e', conflict: '#ef4444', flashpoint: '#f59e0b', ally: '#3b82f6', threat: '#ef4444'
};

// Simplified continent outlines (very rough polygons)
const CONTINENTS = [
  // North America
  "M30,45 L55,25 L80,30 L85,55 L70,70 L55,75 L40,65 Z",
  // South America
  "M55,80 L65,75 L75,85 L70,120 L55,130 L50,110 L48,90 Z",
  // Europe
  "M100,30 L115,25 L125,30 L130,45 L115,50 L105,45 Z",
  // Africa
  "M100,55 L120,50 L135,60 L130,90 L120,105 L105,100 L95,80 Z",
  // Asia
  "M125,20 L160,15 L185,25 L190,50 L175,60 L155,55 L140,50 L130,40 Z",
  // India
  "M145,55 L155,55 L155,75 L148,80 L142,70 Z",
  // Australia
  "M165,90 L185,85 L195,95 L190,110 L175,110 L165,100 Z",
];

const toSVG = (lat: number, lng: number): { x: number; y: number } => ({
  x: ((lng + 180) / 360) * 200,
  y: ((90 - lat) / 180) * 200 * 0.7 + 10
});

export const Minimap: React.FC<Props> = ({ features, center, zoom }) => {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; label: string } | null>(null);
  const centerPos = toSVG(center.lat, center.lng);

  return (
    <div className="relative inline-block font-mono">
      <svg width="200" height="200" viewBox="0 0 200 150" className="bg-[#050508] border border-slate-800 rounded-lg"
        style={{ boxShadow: '0 0 15px rgba(6,182,212,0.1)' }}>
        {/* Grid */}
        {Array.from({ length: 5 }, (_, i) => (
          <React.Fragment key={i}>
            <line x1={i * 50} y1={0} x2={i * 50} y2={150} stroke="#0a0a14" strokeWidth="0.3" />
            <line x1={0} y1={i * 30} x2={200} y2={i * 30} stroke="#0a0a14" strokeWidth="0.3" />
          </React.Fragment>
        ))}

        {/* Continents */}
        {CONTINENTS.map((d, i) => (
          <path key={i} d={d} fill="#0f172a" stroke="#1e293b" strokeWidth="0.5" />
        ))}

        {/* Feature dots */}
        {features.map((f, i) => {
          const pos = toSVG(f.lat, f.lng);
          const color = TYPE_COLORS[f.type] || '#6b7280';
          return (
            <circle key={i} cx={pos.x} cy={pos.y} r={2.5} fill={color} opacity={0.8}
              className="cursor-pointer"
              onMouseEnter={() => setTooltip({ x: pos.x, y: pos.y, label: f.label })}
              onMouseLeave={() => setTooltip(null)} />
          );
        })}

        {/* Center crosshair */}
        <line x1={centerPos.x - 6} y1={centerPos.y} x2={centerPos.x + 6} y2={centerPos.y} stroke="#06b6d4" strokeWidth="0.8" />
        <line x1={centerPos.x} y1={centerPos.y - 6} x2={centerPos.x} y2={centerPos.y + 6} stroke="#06b6d4" strokeWidth="0.8" />
        <circle cx={centerPos.x} cy={centerPos.y} r={4} fill="none" stroke="#06b6d4" strokeWidth="0.5" />

        {/* Zoom label */}
        <text x={4} y={146} fill="#334155" fontSize="6" fontFamily="monospace" fontWeight="bold">ZOOM: {zoom}</text>

        {/* Tooltip */}
        {tooltip && (
          <g>
            <rect x={tooltip.x + 5} y={tooltip.y - 10} width={tooltip.label.length * 4 + 8} height={12} rx={2} fill="#0f172a" stroke="#334155" strokeWidth="0.5" />
            <text x={tooltip.x + 9} y={tooltip.y - 2} fill="#e2e8f0" fontSize="6" fontFamily="monospace">{tooltip.label}</text>
          </g>
        )}
      </svg>
    </div>
  );
};
