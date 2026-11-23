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
      <div className="flex gap-4 border-b border-hairline pb-4">
        <button 
          onClick={() => setFilter('all')}
          className={`text-[11px] font-normal tracking-caption-mono-sm px-3 py-1 ${filter === 'all' ? 'text-ink bg-white/10' : 'text-body-mid'}`}
        >
          ALL_OPERATIONS
        </button>
        <button 
          onClick={() => setFilter('groups')}
          className={`text-[11px] font-normal tracking-caption-mono-sm px-3 py-1 ${filter === 'groups' ? 'text-accent-breeze bg-accent-breeze/10' : 'text-body-mid'}`}
        >
          TIER_ONE_GROUPS
        </button>
        <button 
          onClick={() => setFilter('para')}
          className={`text-[11px] font-normal tracking-caption-mono-sm px-3 py-1 ${filter === 'para' ? 'text-accent-sunset bg-canvas-soft' : 'text-body-mid'}`}
        >
          PARAMILITARY_ACTORS
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Tier One Groups */}
        {(filter === 'all' || filter === 'groups') && groups.map(group => (
          <div key={group.id} className="p-4 border border-hairline/20 bg-canvas-card space-y-4 hover:border-hairline/50 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-[11px] text-body-mid font-normal">{group.country} // {group.status}</span>
              <div className="h-2 w-2 bg-accent-breeze animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-normal text-ink italic tracking-tighter leading-tight">{group.name}</div>
              <div className="text-[11px] text-accent-breeze font-normal">{group.specialization}</div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-hairline">
              {group.theaters.map(t => (
                <span key={t} className="text-[11px] text-body-mid bg-white/5 px-1.5 py-0.5">{t}</span>
              ))}
            </div>
          </div>
        ))}

        {/* Paramilitary */}
        {(filter === 'all' || filter === 'para') && paramilitary.map(para => (
          <div key={para.id} className="p-4 border border-hairline/20 bg-canvas-card space-y-4 hover:border-hairline/50 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-[11px] text-body-mid font-normal">{para.country} // {para.operational_status}</span>
              <div className="h-2 w-2 bg-accent-sunset animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="text-xl font-normal text-ink italic tracking-tighter leading-tight">{para.name}</div>
              <div className="text-[11px] text-accent-sunset font-normal">EST: {para.manpower_est} PERSONNEL</div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-hairline">
              {para.locations.map(l => (
                <span key={l} className="text-[11px] text-body-mid bg-white/5 px-1.5 py-0.5">{l}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-hostile/5 border border-hostile/20 text-[11px] text-hostile leading-relaxed italic uppercase">
        <span className="font-normal block mb-1">Warning: Deniable Activity</span>
        Operational fingerprints for Tier One units are strictly speculative. Real-time geofencing of known SIGINT patterns suggests active engagement in highlighted theaters without official state recognition.
      </div>
    </div>
  );
};

export default SpecOpsDeployment;
