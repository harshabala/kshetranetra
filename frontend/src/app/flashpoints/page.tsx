'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import FlashpointMap, { Flashpoint } from '@/components/FlashpointMap';

export default function FlashpointsPage() {
  const [flashpoints, setFlashpoints] = useState<Flashpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [minSeverity, setMinSeverity] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    // In a real app we would fetch from /api/flashpoints
    // The prompt allows using hardcoded mock data if API doesn't exist yet,
    // but we will build the API in Batch 7 so we try to fetch it.
    const fetchData = async () => {
      try {
        const res = await fetch('/api/flashpoints');
        if (!res.ok) throw new Error('API routing pending');
        const data = await res.json();
        setFlashpoints(data);
      } catch (err) {
        // Fallback mock data while API is not yet wired
        setFlashpoints([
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
        ]);
        setError('API not yet available. Using tactical sim-data.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  const filtered = flashpoints.filter(fp => {
    if (fp.severity < minSeverity) return false;
    if (statusFilter !== 'ALL' && !fp.status.toUpperCase().includes(statusFilter.toUpperCase())) return false;
    return true;
  });

  const total = flashpoints.length;
  const activeCount = flashpoints.filter(f => f.status.toLowerCase().includes('active')).length;
  const escalatingCount = flashpoints.filter(f => f.severity >= 8 || f.status.toLowerCase().includes('escalating')).length;

  return (
    <PageWrapper title="GLOBAL FLASHPOINTS" subtitle="SATELLITE TELEMETRY // PERSISTENT CONFLICT MONITORING">
      <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Summary Stats Bar */}
      <div className="flex gap-4 mb-8 bg-[#0a0a0a] border border-white/10 p-4 rounded-md">
        <div className="flex flex-col border-r border-white/10 pr-6">
          <span className="text-xs text-gray-500 uppercase">Total Monitored</span>
          <span className="text-2xl font-bold text-white">{total}</span>
        </div>
        <div className="flex flex-col border-r border-white/10 pr-6 pl-2">
          <span className="text-xs text-[#00ff41] uppercase">Active Conflicts</span>
          <span className="text-2xl font-bold text-[#00ff41]">{activeCount}</span>
        </div>
        <div className="flex flex-col pl-2">
          <span className="text-xs text-[#ff0040] uppercase">Critical / Escalating</span>
          <span className="text-2xl font-bold text-[#ff0040]">{escalatingCount}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <div className="flex flex-col">
          <label className="text-xs text-gray-500 mb-1">MIN SEVERITY: {minSeverity}</label>
          <input 
            type="range" min="0" max="10" 
            value={minSeverity} 
            onChange={e => setMinSeverity(Number(e.target.value))}
            className="accent-[#00e5ff]"
          />
        </div>
        <div className="flex flex-col ml-8">
          <label className="text-xs text-gray-500 mb-1">STATUS FILTER</label>
          <select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-black text-[#00e5ff] border border-white/20 rounded p-1 text-sm outline-none cursor-pointer"
          >
            <option value="ALL">ALL STATUSES</option>
            <option value="ESCALATING">ESCALATING</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="STABLE">STABLE</option>
          </select>
        </div>
      </div>

      {error && <div className="text-xs text-[#ff0040] mb-4 bg-[#ff0040]/10 p-2 border border-[#ff0040]/20 rounded">{error}</div>}

      {loading ? (
        <div className="text-[#00e5ff] animate-pulse">ACQUIRING SATELLITE TELEMETRY...</div>
      ) : (
        <FlashpointMap flashpoints={filtered} />
      )}
      </div>
    </PageWrapper>
  );
}
