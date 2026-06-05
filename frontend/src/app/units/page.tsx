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
              placeholder="SEARCH_UNITS_BY_NAME_COUNTRY_OR_TYPE..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-white/10 rounded-sm py-2 px-4 text-[10px] font-mono text-[#00ff41] placeholder:text-white/20 focus:border-[#00ff41]/50 outline-none transition-all uppercase"
            />
            <div className="absolute right-3 top-2.5 text-[10px] text-white/20 font-mono">SCANNING...</div>
          </div>
          <div className="flex gap-4">
             <div className="text-[10px] font-mono text-white/40 uppercase">
                Active Formations: <span className="text-white font-black">{(units || []).length}</span>
             </div>
             <div className="text-[10px] font-mono text-white/40 uppercase">
                Filtered: <span className="text-[#00e5ff] font-black">{filteredUnits.length}</span>
             </div>
          </div>
        </div>

        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">RECONSTRUCTING_HIERARCHIES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">UPLINK_FAILURE: {error}</div>}

        <div className="hud-panel overflow-hidden">
          <table className="w-full text-left font-mono text-[10px] border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-white/40">
                <th className="py-3 px-4 uppercase tracking-widest font-black">Designation</th>
                <th className="py-3 px-4 uppercase tracking-widest font-black">Country / Branch</th>
                <th className="py-3 px-4 uppercase tracking-widest font-black">Type</th>
                <th className="py-3 px-4 uppercase tracking-widest font-black">Parent Formation</th>
                <th className="py-3 px-4 uppercase tracking-widest font-black">Readiness</th>
                <th className="py-3 px-4 uppercase tracking-widest font-black">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredUnits.map((u) => (
                <tr key={u.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                  <td className="py-4 px-4">
                    <div className="text-white font-black group-hover:text-[#00ff41] transition-colors">{u.name}</div>
                    <div className="text-[8px] text-white/30 italic">{u.location.description}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="text-white/70">{u.country}</div>
                    <div className="text-[8px] text-white/30 uppercase">{u.branch}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="px-1.5 py-0.5 border border-white/10 text-[9px] text-white/60 uppercase">{u.type}</span>
                  </td>
                  <td className="py-4 px-4 text-white/50">{u.parent_formation}</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1 w-12 bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${u.readiness_pct > 90 ? 'bg-[#00ff41]' : u.readiness_pct > 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                          style={{ width: `${u.readiness_pct}%` }}
                        />
                      </div>
                      <span className="text-white font-bold">{u.readiness_pct}%</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                      u.status === 'combat_ready' ? 'bg-[#00ff41]/10 text-[#00ff41]' :
                      u.status === 'deployed' ? 'bg-[#00e5ff]/10 text-[#00e5ff]' :
                      'bg-white/10 text-white/60'
                    }`}>
                      {u.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUnits.length === 0 && !loading && (
            <div className="py-20 text-center text-white/20 uppercase tracking-widest italic text-xs">
              [NO_RECORDS_MATCH_PARAMETERS]
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
