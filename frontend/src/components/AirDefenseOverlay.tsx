'use client'

import React, { useState } from 'react';
import { PanelCloseButton } from '@/components/ui';

interface ADSystem {
  name: string;
  type: string;
  country: string;
  lat: number;
  lng: number;
  range_km: number;
  altitude_ceiling_m: number;
  targets_tracked: number;
  missiles_ready: number;
  status: 'active' | 'degraded' | 'destroyed';
}

interface Props {
  systems: ADSystem[];
}

const STATUS_COLORS: Record<string, { ring: string; fill: string; text: string }> = {
  active: { ring: '#22c55e', fill: 'rgba(34,197,94,0.08)', text: 'text-accent-breeze' },
  degraded: { ring: '#f59e0b', fill: 'rgba(245,158,11,0.08)', text: 'text-accent-sunset-soft' },
  destroyed: { ring: '#ef4444', fill: 'rgba(239,68,68,0.08)', text: 'text-hostile' }
};

const MAP_W = 800;
const MAP_H = 500;

const latToY = (lat: number) => MAP_H / 2 - (lat / 90) * (MAP_H / 2);
const lngToX = (lng: number) => MAP_W / 2 + (lng / 180) * (MAP_W / 2);
const kmToSvg = (km: number) => km * 0.5;

export const AirDefenseOverlay: React.FC<Props> = ({ systems }) => {
  const [selected, setSelected] = useState<ADSystem | null>(null);

  const gaps = systems.filter(s => s.status === 'destroyed' || s.status === 'degraded').length;

  return (
    <div className="w-full bg-canvas text-body font-mono border border-hairline overflow-hidden">
      <div className="p-4 bg-canvas-soft border-b border-hairline flex justify-between items-center">
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Integrated Air Defense System</span>
          <h2 className="text-lg font-normal text-ink uppercase tracking-tight">AD Coverage Overlay</h2>
        </div>
        <div className="flex items-center gap-4">
          {gaps > 0 && (
            <span className="text-[11px] font-normal text-hostile uppercase px-2 py-1 border border-hairline rounded animate-pulse inline-flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4M12 17h.01" /></svg>
              {gaps} GAPS DETECTED
            </span>
          )}
          <div className="flex gap-3">
            {['active', 'degraded', 'destroyed'].map(s => (
              <div key={s} className="flex items-center gap-1.5">
                <div className="w-2 h-2" style={{ backgroundColor: STATUS_COLORS[s].ring }} />
                <span className="text-[11px] text-body-mid uppercase font-normal">{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex">
        <svg width={MAP_W} height={MAP_H} className="bg-canvas">
          {/* Grid lines */}
          {Array.from({ length: 7 }, (_, i) => {
            const y = (MAP_H / 6) * i;
            return <line key={`h${i}`} x1="0" y1={y} x2={MAP_W} y2={y} stroke="#1e293b" strokeWidth="0.5" />;
          })}
          {Array.from({ length: 9 }, (_, i) => {
            const x = (MAP_W / 8) * i;
            return <line key={`v${i}`} x1={x} y1="0" x2={x} y2={MAP_H} stroke="#1e293b" strokeWidth="0.5" />;
          })}

          {/* Systems */}
          {systems.map((sys, i) => {
            const cx = lngToX(sys.lng);
            const cy = latToY(sys.lat);
            const r = kmToSvg(sys.range_km);
            const colors = STATUS_COLORS[sys.status];
            const isSelected = selected?.name === sys.name;

            return (
              <g key={i} onClick={() => setSelected(isSelected ? null : sys)} className="cursor-pointer">
                {/* Engagement zone */}
                <circle cx={cx} cy={cy} r={r * 0.6} fill={colors.fill} stroke={colors.ring} strokeWidth="1" opacity="0.6" />
                {/* Detection zone */}
                <circle cx={cx} cy={cy} r={r * 0.8} fill="none" stroke={colors.ring} strokeWidth="0.5" strokeDasharray="4 2" opacity="0.4" />
                {/* Outer zone */}
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={colors.ring} strokeWidth="0.3" strokeDasharray="2 4" opacity="0.25" />
                {/* Center dot */}
                <circle cx={cx} cy={cy} r="3" fill={colors.ring} />
                {sys.status === 'destroyed' && (
                  <g>
                    <line x1={cx - 5} y1={cy - 5} x2={cx + 5} y2={cy + 5} stroke="#ef4444" strokeWidth="2" />
                    <line x1={cx + 5} y1={cy - 5} x2={cx - 5} y2={cy + 5} stroke="#ef4444" strokeWidth="2" />
                  </g>
                )}
                {/* Label */}
                <text x={cx} y={cy - 8} fill="#94a3b8" fontSize="11" textAnchor="middle" fontFamily="monospace">
                  {sys.name}
                </text>
                {isSelected && (
                  <circle cx={cx} cy={cy} r={r * 0.6 + 3} fill="none" stroke="white" strokeWidth="1" opacity="0.5" strokeDasharray="3 3">
                    <animate attributeName="stroke-dashoffset" from="0" to="6" dur="1s" repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        {/* Detail Panel */}
        {selected && (
          <div className="w-64 p-4 border-l border-hairline bg-canvas-soft shrink-0 space-y-3">
            <div className="flex justify-between items-start">
              <h3 className="text-sm font-normal text-ink uppercase">{selected.name}</h3>
              <PanelCloseButton onClick={() => setSelected(null)} label="Close air defense detail" />
            </div>
            <div className="space-y-2">
              <DetailRow label="Type" value={selected.type} />
              <DetailRow label="Country" value={selected.country} />
              <DetailRow label="Status" value={selected.status} className={STATUS_COLORS[selected.status].text} />
              <DetailRow label="Range" value={`${selected.range_km} km`} />
              <DetailRow label="Alt Ceiling" value={`${selected.altitude_ceiling_m.toLocaleString()} m`} />
              <DetailRow label="Targets Tracked" value={selected.targets_tracked.toString()} />
              <DetailRow label="Missiles Ready" value={selected.missiles_ready.toString()} />
              <DetailRow label="Coordinates" value={`${selected.lat.toFixed(2)}, ${selected.lng.toFixed(2)}`} />
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="p-3 bg-canvas-soft border-t border-hairline flex gap-6">
        <div className="flex items-center gap-2"><div className="w-4 h-[1px] bg-accent-breeze" /><span className="text-[11px] text-body-mid">Engagement Zone (solid)</span></div>
        <div className="flex items-center gap-2"><div className="w-4 h-[1px] border-t border-dashed border-accent-breeze" /><span className="text-[11px] text-body-mid">Detection Zone (dashed)</span></div>
        <div className="flex items-center gap-2"><div className="w-4 h-[1px] border-t border-dotted border-accent-breeze" /><span className="text-[11px] text-body-mid">Outer Zone (dotted)</span></div>
      </div>
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string; className?: string }> = ({ label, value, className }) => (
  <div className="flex justify-between">
    <span className="text-[11px] text-body-mid font-normal uppercase">{label}</span>
    <span className={`text-[11px] font-normal ${className || 'text-body'}`}>{value}</span>
  </div>
);
