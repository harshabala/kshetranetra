'use client';
import React from 'react';

interface ComparisonItem {
  label: string;
  value: string | number;
}

interface ComparisonSide {
  title: string;
  color?: string;
  items: ComparisonItem[];
}

interface ComparisonPanelProps {
  sideA: ComparisonSide;
  sideB: ComparisonSide;
}

export default function ComparisonPanel({ sideA, sideB }: ComparisonPanelProps) {
  const getWinner = (valA: any, valB: any) => {
    const numA = parseFloat(String(valA));
    const numB = parseFloat(String(valB));
    if (isNaN(numA) || isNaN(numB)) return null;
    if (numA > numB) return 'A';
    if (numB > numA) return 'B';
    return 'DREW';
  };

  const itemsCount = Math.max(sideA.items.length, sideB.items.length);

  return (
    <div className="w-full bg-canvas-card border border-hairline rounded-sm overflow-hidden font-mono uppercase">
      {/* Header */}
      <div className="grid grid-cols-[1fr,60px,1fr] bg-white/5 border-b border-hairline">
        <div className="p-4 text-center">
          <div className="text-[11px] text-body-mid font-normal mb-1 tracking-caption-mono-sm">FORCE_A</div>
          <h3 className="text-2xl font-normal italic tracking-tighter text-ink" style={{ color: sideA.color }}>
            {sideA.title}
          </h3>
        </div>
        <div className="flex items-center justify-center text-body-mid font-normal italic text-xl border-x border-hairline">
          VS
        </div>
        <div className="p-4 text-center">
          <div className="text-[11px] text-body-mid font-normal mb-1 tracking-caption-mono-sm">FORCE_B</div>
          <h3 className="text-2xl font-normal italic tracking-tighter text-ink" style={{ color: sideB.color }}>
            {sideB.title}
          </h3>
        </div>
      </div>

      {/* Comparison Rows */}
      <div className="divide-y divide-white/5">
        {Array.from({ length: itemsCount }).map((_, i) => {
          const itemA = sideA.items[i];
          const itemB = sideB.items[i];
          const winner = getWinner(itemA?.value, itemB?.value);

          return (
            <div key={i} className="grid grid-cols-[1fr,120px,1fr] hover:bg-white/[0.02] transition-colors">
              <div className="p-4 text-right flex items-center justify-end gap-3">
                <span className={`text-xl font-normal italic tracking-tighter ${winner === 'A' ? 'text-accent-breeze' : 'text-ink/60'}`}>
                  {itemA?.value ?? 'N/A'}
                </span>
                {winner === 'A' && <span className="text-accent-breeze text-[11px] animate-pulse">▲</span>}
              </div>
              
              <div className="flex items-center justify-center text-[11px] text-body-mid font-normal border-x border-hairline text-center px-2">
                {itemA?.label || itemB?.label}
              </div>

              <div className="p-4 text-left flex items-center justify-start gap-3">
                {winner === 'B' && <span className="text-accent-breeze text-[11px] animate-pulse">▲</span>}
                <span className={`text-xl font-normal italic tracking-tighter ${winner === 'B' ? 'text-accent-breeze' : 'text-ink/60'}`}>
                  {itemB?.value ?? 'N/A'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Advantage Banner */}
      <div className="p-4 bg-canvas-soft/40 border-t border-hairline text-center">
        <div className="text-[11px] text-body-mid font-normal mb-1 tracking-caption-mono-sm">STRATEGIC_EQUILIBRIUM</div>
        <div className="text-xs font-normal text-accent-breeze tracking-caption-mono-sm flex justify-center items-center gap-4">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-accent-breeze/30" />
          CALCULATING ADVANTAGE...
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-accent-breeze/30" />
        </div>
      </div>
    </div>
  );
}
