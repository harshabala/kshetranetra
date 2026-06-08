'use client';

import React, { useState } from 'react';

export interface ForceData {
  country_code: string;
  army: number;
  navy: number;
  air_force: number;
  special_forces: number;
  reserves: number;
}

export interface ForceCompositionChartProps {
  forces: ForceData[];
}

const BRANCHES = [
  { key: 'army', label: 'Army', color: '#a0c3ec', token: 'bg-accent-breeze' },
  { key: 'navy', label: 'Navy', color: '#c4b5fd', token: 'bg-accent-twilight' },
  { key: 'air_force', label: 'Air Force', color: '#7c3aed', token: 'bg-accent-dusk' },
  { key: 'special_forces', label: 'Special Forces', color: '#e85d5d', token: 'bg-hostile' },
  { key: 'reserves', label: 'Reserves', color: '#ff7a17', token: 'bg-accent-sunset' },
] as const;

function formatNumber(num: number) {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return num.toLocaleString();
}

export function ForceCompositionChart({ forces }: ForceCompositionChartProps) {
  const [tooltip, setTooltip] = useState<{
    country: string;
    branch: string;
    value: number;
    color: string;
  } | null>(null);

  const sortedForces = [...forces]
    .map((f) => ({
      ...f,
      total: f.army + f.navy + f.air_force + f.special_forces + f.reserves,
    }))
    .sort((a, b) => b.total - a.total);

  const maxTotal = Math.max(...sortedForces.map((f) => f.total), 1);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-hairline pb-4">
        <div>
          <h3 className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-ink">
            Force composition
          </h3>
          <p className="text-body-sm text-body-mid mt-1">Total personnel by branch</p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {BRANCHES.map((b) => (
            <div key={b.key} className="flex items-center gap-2 text-caption-mono-sm font-mono uppercase tracking-caption-mono-sm text-body-mid">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: b.color }} />
              {b.label}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 min-w-0">
        {sortedForces.map((force) => (
          <div
            key={force.country_code}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)_4rem] sm:grid-cols-[3rem_minmax(0,1fr)_4.5rem] items-center gap-2 sm:gap-3"
          >
            <span className="font-mono text-body-sm text-accent-breeze text-right shrink-0">{force.country_code}</span>

            <div
              className="flex h-8 min-w-0 w-full overflow-hidden rounded-sm border border-hairline bg-canvas-soft"
              role="img"
              aria-label={`${force.country_code} force composition`}
            >
              {BRANCHES.map((branch) => {
                const value = force[branch.key as keyof ForceData] as number;
                if (!value) return null;
                const widthPct = (value / maxTotal) * 100;
                return (
                  <div
                    key={branch.key}
                    className="h-full transition-opacity hover:opacity-80 cursor-crosshair"
                    style={{ width: `${widthPct}%`, backgroundColor: branch.color, minWidth: widthPct > 0 ? '2px' : 0 }}
                    onMouseEnter={() =>
                      setTooltip({ country: force.country_code, branch: branch.label, value, color: branch.color })
                    }
                    onMouseLeave={() => setTooltip(null)}
                  />
                );
              })}
            </div>

            <span className="font-mono text-caption-mono-sm text-body-mid text-right tabular-nums">
              {formatNumber(force.total)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex justify-between font-mono text-caption-mono-sm text-body-mid pt-1 border-t border-hairline/50">
        <span>0</span>
        <span>{formatNumber(maxTotal * 0.5)}</span>
        <span>{formatNumber(maxTotal)}</span>
      </div>

      {tooltip && (
        <div className="rounded-sm border border-hairline bg-canvas-card px-3 py-2 text-body-sm">
          <span className="font-mono text-ink">{tooltip.country}</span>
          <span className="text-body-mid"> · </span>
          <span style={{ color: tooltip.color }}>{tooltip.branch}</span>
          <span className="text-body-mid"> — </span>
          <span className="font-mono text-ink tabular-nums">{tooltip.value.toLocaleString()}</span>
        </div>
      )}
    </div>
  );
}