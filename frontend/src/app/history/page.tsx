'use client'

import React from 'react';
import { ConflictTimeline, Conflict } from '@/components/ConflictTimeline';
const historicalConflictsData = require('@/data/seed/historical_conflicts.json') as any[];

// In a real app, this would be fetched from an API. 
// For this module, we'll use the seed data directly.
const conflicts = historicalConflictsData as Conflict[];

export default function HistoryPage() {
  const totalConflicts = conflicts.length;
  const totalCasualties = conflicts.reduce((acc, c) => acc + c.casualties.side_a + c.casualties.side_b + c.casualties.civilian, 0);
  const longestConflict = conflicts.reduce((prev, current) => (prev.duration_days > current.duration_days) ? prev : current);

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-8 font-mono">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-8">
        <div>
          <div className="text-red-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Intelligence Database</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Historical Precedents
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            "Those who cannot remember the past are condemned to repeat it." — Analysis of global kinetic engagements and strategic miscalculations (1967-Present).
          </p>
        </div>

        {/* Global Stats HUD */}
        <div className="flex gap-8 bg-slate-900/40 p-6 border border-slate-800 rounded-lg shadow-inner">
          <StatBox label="Total Recorded Conflicts" value={totalConflicts.toString()} />
          <StatBox label="Aggregate Casualties" value={(totalCasualties / 1000).toFixed(1) + 'K'} color="text-red-500" />
          <StatBox label="Longest Intensive Phase" value={`${longestConflict.duration_days}D`} subValue={longestConflict.id.split('-')[0].toUpperCase()} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-8 h-[calc(100vh-280px)]">
        <ConflictTimeline conflicts={conflicts} />
      </div>

      {/* Footer Info */}
      <div className="flex justify-between items-center text-[10px] text-slate-600 uppercase tracking-widest border-t border-slate-900 pt-4">
        <div>KSHETRANETRA // HISTORICAL_MODULE_V1.0</div>
        <div className="flex gap-4">
          <span>SECURE_ACCESS: GRANTED</span>
          <span>LAST_DB_SYNC: {new Date().toISOString().split('T')[0]}</span>
        </div>
      </div>
    </div>
  );
}

const StatBox: React.FC<{ label: string; value: string; color?: string; subValue?: string }> = ({ label, value, color = "text-white", subValue }) => (
  <div className="flex flex-col">
    <span className="text-[10px] text-slate-500 uppercase tracking-tighter mb-1">{label}</span>
    <div className="flex items-baseline gap-2">
      <span className={`text-2xl font-black ${color}`}>{value}</span>
      {subValue && <span className="text-[10px] text-slate-700">{subValue}</span>}
    </div>
  </div>
);
