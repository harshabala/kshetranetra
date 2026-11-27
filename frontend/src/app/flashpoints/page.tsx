'use client';

import React, { useState, useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import FlashpointMap, { Flashpoint } from '@/components/FlashpointMap';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA: Flashpoint[] = [
  {
    id: 'fp-taiwan',
    name: 'Taiwan Strait',
    lat: 23.5,
    lng: 119.5,
    severity: 9,
    status: 'Escalating',
    parties: ['CHN', 'TWN', 'USA'],
    background: 'Increased PLA Navy encirclement drills and ADIZ incursions. Fears of imminent blockade or amphibious assault.'
  },
  {
    id: 'fp-scs',
    name: 'South China Sea / Spratlys',
    lat: 10.0,
    lng: 114.0,
    severity: 7,
    status: 'Active Standoff',
    parties: ['CHN', 'PHL', 'VNM', 'USA'],
    background: 'Frequent clashes between Chinese Coast Guard and Philippine resupply missions near Second Thomas Shoal.'
  }
];

export default function FlashpointsPage() {
  const { data: flashpoints, loading, error, apiError, isDemoData } = useApiData<Flashpoint[]>('/api/flashpoints', FALLBACK_DATA);

  // Filters
  const [minSeverity, setMinSeverity] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filtered = useMemo(() => (flashpoints || []).filter(fp => {
    if (fp.severity < minSeverity) return false;
    if (statusFilter !== 'ALL' && !fp.status.toUpperCase().includes(statusFilter.toUpperCase())) return false;
    return true;
  }), [flashpoints, minSeverity, statusFilter]);

  const stats = useMemo(() => {
    const fps = flashpoints || [];
    return {
      total: fps.length,
      activeCount: fps.filter(f => f.status.toLowerCase().includes('active')).length,
      escalatingCount: fps.filter(f => f.severity >= 8 || f.status.toLowerCase().includes('escalating')).length
    };
  }, [flashpoints]);

  return (
    <PageWrapper title="GLOBAL FLASHPOINTS" subtitle="SATELLITE TELEMETRY // PERSISTENT CONFLICT MONITORING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-6 pb-20 mt-4">
        {loading && <div className="text-accent-twilight animate-pulse font-mono tracking-caption-mono-sm uppercase mb-4 px-4 py-2 border border-accent-twilight/20 bg-accent-twilight/5">[ACQUIRING_SATELLITE_TELEMETRY] :: SYNCHRONIZING_ORBITAL_PHASE...</div>}
        {error && <div className="text-hostile font-mono py-2 px-4 border border-hostile/20 bg-hostile/5 mb-4 uppercase">TELEMETRY_FAILURE: {error}</div>}

        {/* Summary Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-canvas-card border border-hairline p-5 rounded-sm flex flex-col items-center justify-center">
            <span className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm mb-1 leading-none">Total Monitored</span>
            <span className="text-3xl font-normal text-ink leading-none">{stats.total}</span>
          </div>
          <div className="bg-canvas-card border border-hairline p-5 rounded-sm flex flex-col items-center justify-center">
            <span className="text-[11px] text-ink/50 uppercase font-normal tracking-caption-mono-sm mb-1 leading-none">Active Conflicts</span>
            <span className="text-3xl font-normal text-ink leading-none">{stats.activeCount}</span>
          </div>
          <div className="bg-canvas-card border border-hairline p-5 rounded-sm flex flex-col items-center justify-center">
            <span className="text-[11px] text-hostile/50 uppercase font-normal tracking-caption-mono-sm mb-1 leading-none">Critical / Escalating</span>
            <span className="text-3xl font-normal text-hostile leading-none">{stats.escalatingCount}</span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-8 items-end mb-6 bg-white/5 p-6 border border-hairline rounded-sm">
          <div className="flex flex-col min-w-[200px]">
            <label className="text-[11px] text-body-mid mb-2 font-normal tracking-caption-mono-sm uppercase">Minimum Severity: {minSeverity}</label>
            <input 
              type="range" min="0" max="10" 
              aria-label="Minimum Severity"
              value={minSeverity} 
              onChange={e => setMinSeverity(Number(e.target.value))}
              className="accent-hud-cyan h-1.5 rounded-full bg-white/10 cursor-pointer"
            />
          </div>
          <div className="flex flex-col min-w-[200px]">
            <label className="text-[11px] text-body-mid mb-2 font-normal tracking-caption-mono-sm uppercase">Status Filter</label>
            <select 
              value={statusFilter} 
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Status Filter"
              className="bg-canvas text-accent-twilight border border-white/20 rounded-sm pb-1.5 pt-1 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze cursor-pointer font-normal tracking-tight"
            >
              <option value="ALL">ALL STATUSES</option>
              <option value="ESCALATING">ESCALATING</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="STABLE">STABLE</option>
            </select>
          </div>
        </div>

        <FlashpointMap flashpoints={filtered} />
      </div>
    </PageWrapper>
  );
}
