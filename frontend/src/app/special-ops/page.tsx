'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import SpecialOperations from '@/components/SpecialOperations';
import { useApiData } from '@/hooks/useApiData';

interface SOFUnit {
  name: string;
  country: string;
  branch: string;
  established: number;
  personnel_est: string;
  specializations: string[];
  notable_operations: Array<{
    name: string;
    year: number;
    location: string;
    outcome: string;
  }>;
  equipment: string[];
  motto: string;
  selection_rate_pct: number | null;
}

export default function SpecialOpsPage() {
  const { data: sofUnits, loading, error, apiError, isDemoData } = useApiData<SOFUnit[]>('/api/special-forces', []);

  const totalUnits = sofUnits?.length || 0;
  
  const oldestUnit = useMemo(() => {
    if (!sofUnits || sofUnits.length === 0) return null;
    return sofUnits.reduce((o, u) => u.established < o.established ? u : o, sofUnits[0]);
  }, [sofUnits]);

  const specCounts = useMemo(() => {
    if (!sofUnits) return [];
    const c: Record<string, number> = {};
    sofUnits.forEach((u) => u.specializations.forEach((s) => c[s] = (c[s] || 0) + 1));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [sofUnits]);

  return (
    <PageWrapper title="SPECIAL OPERATIONS FORCES" subtitle="ELITE UNITS // CAPABILITIES, OPERATIONS, AND EQUIPMENT MONITOR" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-xs px-1">DECRYPTING_OPERATIONAL_FILES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">SECURITY_BREACH: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-canvas-card border border-accent-breeze/20 rounded-sm p-6 text-center group hover:border-accent-breeze/40 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">UNITS_TRACKED</div>
            <div className="text-ink text-4xl font-normal font-mono animate-glitch">{totalUnits}</div>
            <div className="w-full h-1 bg-canvas-soft mt-3 overflow-hidden rounded-full">
              <div className="h-full bg-accent-breeze w-full animate-pulse" />
            </div>
          </div>

          <div className="bg-canvas-card border border-accent-sunset/20 rounded-sm p-6 text-center group hover:border-white/25 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">OLDEST_ESTABLISHED</div>
            <div className="text-accent-sunset text-lg font-normal font-mono truncate px-2">{oldestUnit?.name || 'N/A'}</div>
            <div className="text-body-mid text-[10px] mt-1 font-mono uppercase font-normal tracking-tighter">EST. {oldestUnit?.established || '????'}</div>
          </div>

          <div className="bg-canvas-card border border-accent-twilight/20 rounded-sm p-6 text-center group hover:border-accent-twilight/40 transition-all">
            <div className="text-[10px] text-body-mid font-normal uppercase tracking-caption-mono-sm mb-2 font-mono">PEAK_SPECIALIZATION</div>
            <div className="text-accent-twilight text-2xl font-normal font-mono">{specCounts[0]?.[0] || 'N/A'}</div>
            <div className="text-body-mid text-[10px] mt-1 font-mono uppercase font-normal tracking-tighter">{specCounts[0]?.[1] || 0} UNITS ACTIVE</div>
          </div>
        </div>

        <div className="bg-canvas border border-hairline rounded-sm overflow-hidden">
          <SpecialOperations units={sofUnits || []} />
        </div>
      </div>
    </PageWrapper>
  );
}
