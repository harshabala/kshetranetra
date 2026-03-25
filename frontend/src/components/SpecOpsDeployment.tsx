'use client';

import React, { useState } from 'react';

interface SpecOpsGroup {
  id: string;
  name: string;
  country: string;
  specialization: string;
  status: string;
  theaters: string[];
  covert_index: number;
}

interface Paramilitary {
  id: string;
  name: string;
  country: string;
  operational_status: string;
  locations: string[];
  manpower_est: number;
  funding_source: string;
}

interface Props {
  groups: SpecOpsGroup[];
  paramilitary: Paramilitary[];
}

const SpecOpsDeployment: React.FC<Props> = ({ groups, paramilitary }) => {
  const [filter, setFilter] = useState<'all' | 'groups' | 'para'>('all');

  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex gap-4 border-b border-white/10 pb-4">
        <button 
          onClick={() => setFilter('all')}
          className={`text-[10px] font-bold tracking-widest px-3 py-1 ${filter === 'all' ? 'text-white bg-white/10' : 'text-white/40'}`}
        >
          ALL_OPERATIONS
        </button>
        <button 
          onClick={() => setFilter('groups')}
          className={`text-[10px] font-bold tracking-widest px-3 py-1 ${filter === 'groups' ? 'text-[#00e5ff] bg-[#00e5ff]/10' : 'text-white/40'}`}
        >
          TIER_ONE_GROUPS
        </button>
        <button 
          onClick={() => setFilter('para')}
          className={`text-[10px] font-bold tracking-widest px-3 py-1 ${filter === 'para' ? 'text-[#ffbf00] bg-[#ffbf00]/10' : 'text-white/40'}`}
        >
          PARAMILITARY_ACTORS
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Tier One Groups */}
        {(filter === 'all' || filter === 'groups') && groups.map(group => (
          <div key={group.id} className="p-4 border border-[#00e5ff]/20 bg-[#111] space-y-4 hover:border-[#00e5ff]/50 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-[9px] text-white/30 font-bold">{group.country} // {group.status}</span>
              <div className="h-2 w-2 rounded-full bg-[#00e5ff] animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-black text-white italic tracking-tighter leading-tight">{group.name}</div>
              <div className="text-[10px] text-[#00e5ff] font-bold">{group.specialization}</div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
              {group.theaters.map(t => (
                <span key={t} className="text-[8px] text-white/40 bg-white/5 px-1.5 py-0.5">{t}</span>
              ))}
            </div>
          </div>
        ))}

        {/* Paramilitary */}
        {(filter === 'all' || filter === 'para') && paramilitary.map(para => (
          <div key={para.id} className="p-4 border border-[#ffbf00]/20 bg-[#111] space-y-4 hover:border-[#ffbf00]/50 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-[9px] text-white/30 font-bold">{para.country} // {para.operational_status}</span>
              <div className="h-2 w-2 rounded-full bg-[#ffbf00] animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-black text-white italic tracking-tighter leading-tight">{para.name}</div>
              <div className="text-[10px] text-[#ffbf00] font-bold">EST: {para.manpower_est} PERSONNEL</div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
              {para.locations.map(l => (
                <span key={l} className="text-[8px] text-white/40 bg-white/5 px-1.5 py-0.5">{l}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-[#ff0040]/5 border border-[#ff0040]/20 text-[9px] text-[#ff0040] leading-relaxed italic uppercase">
        <span className="font-black block mb-1">Warning: Deniable Activity</span>
        Operational fingerprints for Tier One units are strictly speculative. Real-time geofencing of known SIGINT patterns suggests active engagement in highlighted theaters without official state recognition.
      </div>
    </div>
  );
};

export default SpecOpsDeployment;
