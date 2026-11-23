'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { TerrainAnalyzer } from '@/components/TerrainAnalyzer';
import { useApiData } from '@/hooks/useApiData';

interface TerrainProfile {
  id: string;
  name: string;
  region: string;
  terrain_type: "desert" | "arctic" | "jungle" | "mountain" | "urban" | "plains" | "littoral" | "archipelago";
  elevation_range_m: { min: number; max: number };
  climate: string;
  key_features: string[];
  military_implications: {
    mobility: string;
    concealment: string;
    logistics: string;
    air_operations: string;
    special_considerations: string[];
  };
  historical_battles: string[];
  chokepoints: Array<{
    name: string;
    lat: number;
    lng: number;
    strategic_value: string;
  }>;
}

export default function TerrainPage() {
  const { data: terrainProfiles, loading, error, apiError, isDemoData } = useApiData<TerrainProfile[]>('/api/terrain', []);

  const maxElev = useMemo(() => {
    if (!terrainProfiles || terrainProfiles.length === 0) return 0;
    return Math.max(...terrainProfiles.map(p => p.elevation_range_m.max));
  }, [terrainProfiles]);

  const terrainCounts = useMemo(() => {
    if (!terrainProfiles) return {};
    return terrainProfiles.reduce((acc: Record<string, number>, p) => {
      acc[p.terrain_type] = (acc[p.terrain_type] || 0) + 1;
      return acc;
    }, {});
  }, [terrainProfiles]);

  const primaryTypes = useMemo(() => {
    const sorted = Object.entries(terrainCounts).sort((a, b) => b[1] - a[1]);
    return sorted.slice(0, 2).map(([type]) => type.toUpperCase()).join(' / ') || 'N/A';
  }, [terrainCounts]);

  return (
    <PageWrapper title="TERRAIN & ENVIRONMENT" subtitle="GEOSPATIAL INTELLIGENCE // ENVIRONMENTAL PROFILING & STRATEGIC CHOKEPOINTS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">SCANNING_GEOSPATIAL_DATABASES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">SATELLITE_LINK_FAILURE: {error}</div>}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-canvas-card border border-hairline p-6 rounded-sm">
          <div className="space-y-1">
            <p className="text-body-mid text-xs italic font-mono uppercase">
              Detailed environmental profiling of global tactical theaters. Analysis of elevation, climate, and strategic chokepoints.
            </p>
          </div>

          <div className="flex gap-8">
            <div className="flex flex-col">
              <span className="text-[11px] text-body-mid uppercase font-normal mb-1 font-mono tracking-tighter">MAX_ELEVATION_ANALYZED</span>
              <span className="text-2xl font-normal text-ink italic tracking-tighter font-mono">{maxElev}M</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] text-body-mid uppercase font-normal mb-1 font-mono tracking-tighter">PRIMARY_THEATER_TYPES</span>
              <span className="text-2xl font-normal text-accent-twilight italic tracking-tighter font-mono">{primaryTypes}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          <div className="xl:col-span-3 bg-canvas border border-hairline rounded-sm overflow-hidden p-4">
            <TerrainAnalyzer profiles={terrainProfiles || []} />
          </div>
          <div className="space-y-6">
            <h3 className="text-xs font-normal text-body-mid uppercase flex items-center gap-2 font-mono">
              <span className="w-1 h-3 bg-accent-twilight" /> TERRAIN TYPE DISTRIBUTION
            </h3>
            <div className="space-y-4">
              {Object.entries(terrainCounts).map(([type, count]) => (
                <div key={type} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] uppercase font-normal text-body font-mono">
                    <span>{type.replace('_', ' ')}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-twilight" style={{ width: `${(count / (terrainProfiles?.length || 1)) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-white/5 border border-hairline text-[11px] text-body-mid leading-relaxed uppercase italic font-mono">
              HEURISTIC: Tactical mobility coefficients are adjusted for climate-specific mechanical wear and logistics throughput limits.
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
