'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Airfield {
  id: string;
  name: string;
  country: string;
  type: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  capacity: number;
}

export default function AirfieldsPage() {
  const { data: airfieldsData, loading, error, apiError, isDemoData } = useApiData<Airfield[]>('/api/airfields', []);
  const airfields = airfieldsData || [];

  return (
    <PageWrapper 
      title="AIRFIELDS & AIR BASES" 
      subtitle="GLOBAL STAGING INFRASTRUCTURE // SORTIE CAPACITY & GEOSPATIAL LOGISTICS"
     isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Status Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-canvas border border-accent-twilight/20 p-4 rounded-sm">
            <div className="text-[11px] text-accent-twilight/60 uppercase tracking-caption-mono-sm mb-1 font-normal">Total Operations Hubs</div>
            <div className="text-2xl font-normal text-accent-twilight italic tracking-tighter">
              {loading ? '---' : airfields.length} SITES
            </div>
          </div>
          <div className="bg-canvas border border-accent-breeze/20 p-4 rounded-sm">
            <div className="text-[11px] text-ink/60 uppercase tracking-caption-mono-sm mb-1 font-normal">Total Hangar Capacity</div>
            <div className="text-2xl font-normal text-ink italic tracking-tighter">
              {loading ? '---' : airfields.reduce((acc, curr) => acc + curr.capacity, 0)} UNITS
            </div>
          </div>
          <div className="bg-canvas border border-accent-sunset/20 p-4 rounded-sm">
            <div className="text-[11px] text-accent-sunset/60 uppercase tracking-caption-mono-sm mb-1 font-normal">Average Capacity</div>
            <div className="text-2xl font-normal text-accent-sunset italic tracking-tighter">
              {loading || airfields.length === 0 ? '---' : Math.round(airfields.reduce((acc, curr) => acc + curr.capacity, 0) / airfields.length)}
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-ink font-mono animate-pulse tracking-caption-mono-sm uppercase">
              Initializing_Uplink...
            </div>
          </div>
        )}

        {error && (
          <div className="bg-hostile/10 border border-hostile/30 p-6 rounded-sm">
            <div className="text-hostile font-normal mb-2 uppercase tracking-caption-mono-sm text-sm">Intel_Link_Failure</div>
            <div className="text-hostile/80 font-mono text-xs">{error}</div>
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {airfields.map((airfield) => (
              <div 
                key={airfield.id}
                className="group bg-canvas border border-hairline hover:border-accent-twilight/50 p-5 rounded-sm transition-all duration-300 relative overflow-hidden"
              >
                {/* Accent line */}
                <div className="absolute top-0 left-0 w-1 h-full bg-accent-twilight/20 group-hover:bg-accent-twilight transition-colors" />
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-sm font-normal text-ink tracking-caption-mono-sm uppercase group-hover:text-accent-twilight transition-colors">
                      {airfield.name}
                    </h3>
                    <div className="text-[11px] text-accent-twilight font-normal mt-1 tracking-wider opacity-70">
                      {airfield.country} // {airfield.id}
                    </div>
                  </div>
                  <div className="bg-accent-twilight/10 px-2 py-1 rounded text-[11px] font-normal text-accent-twilight border border-accent-twilight/20 uppercase">
                    {airfield.type}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-white/5 p-3 rounded border border-hairline">
                    <div className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm mb-1">Capacity</div>
                    <div className="text-lg font-normal text-ink italic tracking-tighter">
                      {airfield.capacity}
                    </div>
                  </div>
                  <div className="bg-white/5 p-3 rounded border border-hairline">
                    <div className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm mb-1">Coordinates</div>
                    <div className="text-[11px] font-mono text-accent-twilight/80 truncate">
                      {airfield.coordinates.lat.toFixed(4)}, {airfield.coordinates.lng.toFixed(4)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                   <div className="h-px flex-1 bg-white/10" />
                   <div className="ml-3 text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">
                     Secure_Link_Active
                   </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
