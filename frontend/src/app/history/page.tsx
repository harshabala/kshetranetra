'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { ConflictTimeline, Conflict } from '@/components/ConflictTimeline';
import { useApiData } from '@/hooks/useApiData';

export default function HistoryPage() {
  const { data: conflicts, loading, error, apiError, isDemoData } = useApiData<Conflict[]>('/api/history', []);

  const safeConflicts = conflicts || [];
  const totalConflicts = safeConflicts.length;
  const totalCasualties = safeConflicts.reduce((acc, c) => acc + (c.casualties?.side_a || 0) + (c.casualties?.side_b || 0) + (c.casualties?.civilian || 0), 0);
  const longestConflict = safeConflicts.length > 0 
    ? safeConflicts.reduce((prev, current) => (prev.duration_days > current.duration_days) ? prev : current)
    : null;

  return (
    <PageWrapper title="HISTORICAL PRECEDENTS" subtitle="INTELLIGENCE DATABASE // ANALYSIS OF GLOBAL KINETIC ENGAGEMENTS (1967-PRESENT)" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4 px-4 uppercase">RETRIEVING_HISTORICAL_ORBAT...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase">DATABASE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex gap-8 bg-slate-900/40 p-6 border border-slate-800 rounded-lg shadow-inner">
          <StatBox label="Total Recorded Conflicts" value={totalConflicts.toString()} />
          <StatBox label="Aggregate Casualties" value={(totalCasualties / 1000).toFixed(1) + 'K'} color="text-[#ff0040]" />
          {longestConflict && (
            <StatBox label="Longest Intensive Phase" value={`${longestConflict.duration_days}D`} subValue={longestConflict.id.split('-')[0].toUpperCase()} />
          )}
        </div>

        <div className="h-[calc(100vh-280px)] min-h-[600px]">
          <ConflictTimeline conflicts={safeConflicts} />
        </div>
      </div>
    </PageWrapper>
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
