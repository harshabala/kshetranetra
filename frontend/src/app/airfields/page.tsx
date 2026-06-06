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
          <div className="bg-hud-bg border border-hud-cyan/20 p-4 rounded-lg shadow-[0_0_15px_rgba(0,229,255,0.05)]">
            <div className="text-[10px] text-hud-cyan/60 uppercase tracking-widest mb-1 font-bold">Total Operations Hubs</div>
            <div className="text-2xl font-black text-hud-cyan italic tracking-tighter">
              {loading ? '---' : airfields.length} SITES
            </div>
          </div>
          <div className="bg-hud-bg border border-hud-green/20 p-4 rounded-lg shadow-[0_0_15px_rgba(0,255,65,0.05)]">
            <div className="text-[10px] text-hud-green/60 uppercase tracking-widest mb-1 font-bold">Total Hangar Capacity</div>
            <div className="text-2xl font-black text-hud-green italic tracking-tighter">
              {loading ? '---' : airfields.reduce((acc, curr) => acc + curr.capacity, 0)} UNITS
            </div>
          </div>
          <div className="bg-hud-bg border border-hud-amber/20 p-4 rounded-lg shadow-[0_0_15px_rgba(255,191,0,0.05)]">
            <div className="text-[10px] text-hud-amber/60 uppercase tracking-widest mb-1 font-bold">Average Capacity</div>
            <div className="text-2xl font-black text-hud-amber italic tracking-tighter">
              {loading || airfields.length === 0 ? '---' : Math.round(airfields.reduce((acc, curr) => acc + curr.capacity, 0) / airfields.length)}
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-hud-green font-mono animate-pulse tracking-[0.3em] uppercase">
              Initializing_Uplink...
            </div>
          </div>
        )}

        {error && (
          <div className="bg-hud-red/10 border border-hud-red/30 p-6 rounded-lg">
            <div className="text-hud-red font-bold mb-2 uppercase tracking-widest text-sm">Intel_Link_Failure</div>
            <div className="text-hud-red/80 font-mono text-xs">{error}</div>
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {airfields.map((airfield) => (
              <div 
                key={airfield.id}
                className="group bg-hud-bg border border-white/10 hover:border-hud-cyan/50 p-5 rounded-lg transition-all duration-300 relative overflow-hidden"
              >
                {/* Accent line */}
                <div className="absolute top-0 left-0 w-1 h-full bg-hud-cyan/20 group-hover:bg-hud-cyan transition-colors" />
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-sm font-black text-white tracking-widest uppercase group-hover:text-hud-cyan transition-colors">
                      {airfield.name}
                    </h3>
                    <div className="text-[10px] text-hud-cyan font-bold mt-1 tracking-wider opacity-70">
                      {airfield.country} // {airfield.id}
                    </div>
                  </div>
                  <div className="bg-hud-cyan/10 px-2 py-1 rounded text-[10px] font-bold text-hud-cyan border border-hud-cyan/20 uppercase">
                    {airfield.type}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-white/5 p-3 rounded border border-white/5">
                    <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1">Capacity</div>
                    <div className="text-lg font-black text-white italic tracking-tighter">
                      {airfield.capacity}
                    </div>
                  </div>
                  <div className="bg-white/5 p-3 rounded border border-white/5">
                    <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1">Coordinates</div>
                    <div className="text-[10px] font-mono text-hud-cyan/80 truncate">
                      {airfield.coordinates.lat.toFixed(4)}, {airfield.coordinates.lng.toFixed(4)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                   <div className="h-px flex-1 bg-white/10" />
                   <div className="ml-3 text-[8px] text-gray-600 font-mono uppercase tracking-widest">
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
