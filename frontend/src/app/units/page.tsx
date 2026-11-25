'use client';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Unit {
  id: string;
  name: string;
  country: string;
  branch: string;
  type: string;
  parent_formation: string;
  strength: number;
  readiness_pct: number;
  status: string;
  location: {
    description: string;
  };
}

export default function UnitsRegistryPage() {
  const { data: units, loading, error, apiError, isDemoData } = useApiData<Unit[]>('/api/units', []);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUnits = (units || []).filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.country.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <PageWrapper title="MILITARY UNITS REGISTRY" subtitle="ORDER OF BATTLE // FORMATION TRACKING // READINESS MONITORING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <input
              type="text"
              aria-label="Search units by name, country, or type"
              placeholder="SEARCH_UNITS_BY_NAME_COUNTRY_OR_TYPE..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-canvas border border-hairline rounded-sm py-2 px-4 text-[11px] font-mono text-ink placeholder:text-ink/20 focus:border-hairline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze transition-all uppercase"
            />
            <div className="absolute right-3 top-2.5 text-[11px] text-ink/20 font-mono">SCANNING...</div>
          </div>
          <div className="flex gap-4">
             <div className="text-[11px] font-mono text-body-mid uppercase">
                Active Formations: <span className="text-ink font-normal">{(units || []).length}</span>
             </div>
             <div className="text-[11px] font-mono text-body-mid uppercase">
                Filtered: <span className="text-accent-twilight font-normal">{filteredUnits.length}</span>
             </div>
          </div>
        </div>

        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">RECONSTRUCTING_HIERARCHIES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">UPLINK_FAILURE: {error}</div>}

        <div className="hud-panel overflow-hidden">
          <table className="w-full text-left font-mono text-[11px] border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-hairline text-body-mid">
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Designation</th>
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Country / Branch</th>
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Type</th>
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Parent Formation</th>
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Readiness</th>
                <th className="py-3 px-4 uppercase tracking-caption-mono-sm font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredUnits.map((u) => (
                <tr key={u.id} className="border-b border-hairline hover:bg-white/[0.02] transition-colors group">
                  <td className="py-4 px-4">
                    <div className="text-ink font-normal group-hover:text-ink transition-colors">{u.name}</div>
                    <div className="text-[11px] text-body-mid italic">{u.location.description}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-ink/70">{u.country}</div>
                    <div className="text-[11px] text-body-mid uppercase">{u.branch}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-1.5 py-0.5 border border-hairline text-[11px] text-ink/60 uppercase">{u.type}</span>
                  </td>
                  <td className="py-4 px-4 text-body-mid">{u.parent_formation}</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1 w-12 bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${u.readiness_pct > 90 ? 'bg-accent-breeze' : u.readiness_pct > 70 ? 'bg-amber-500' : 'bg-hostile'}`}
                          style={{ width: `${u.readiness_pct}%` }}
                        />
                      </div>
                      <span className="text-ink font-normal">{u.readiness_pct}%</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-normal uppercase ${ u.status === 'combat_ready' ? 'bg-canvas-soft text-ink' : u.status === 'deployed' ? 'bg-accent-twilight/10 text-accent-twilight' : 'bg-white/10 text-ink/60' }`}>
                      {u.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUnits.length === 0 && !loading && (
            <div className="py-20 text-center text-ink/20 uppercase tracking-caption-mono-sm italic text-xs">
              [NO_RECORDS_MATCH_PARAMETERS]
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
