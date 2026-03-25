'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

const ASSETS = [
  { name: 'Trans-Pacific Undersea Cable', type: 'COMMUNICATIONS', status: 'PROTECTED', health: 98 },
  { name: 'Nord Stream Integrated Hub', type: 'ENERGY', status: 'DEGRADED', health: 12 },
  { name: 'SpaceX Starlink Constellation', type: 'COMMUNICATIONS', status: 'THREATENED', health: 74 },
  { name: 'Global GPS Network', type: 'PNT', status: 'PROTECTED', health: 99 },
  { name: 'Power Grid - North America', type: 'ENERGY', status: 'VULNERABLE', health: 82 },
  { name: 'AWS Northern Virginia (US-EAST-1)', type: 'CLOUD', status: 'PROTECTED', health: 100 },
];

export default function InfrastructurePage() {
  return (
    <PageWrapper title="CRITICAL INFRASTRUCTURE" subtitle="DREAD ANALYSIS AND HYBRID WARFARE VULNERABILITY MAPPING">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ASSETS.map(asset => (
            <div key={asset.name} className="hud-panel p-6 border border-white/10 hover:border-kn-info/40 transition group">
               <div className="flex justify-between items-start mb-4">
                  <div className={`text-[8px] font-bold px-1.5 py-0.5 rounded tracking-tighter ${
                    asset.type === 'COMMUNICATIONS' ? 'bg-[#00e5ff]/20 text-[#00e5ff]' :
                    asset.type === 'ENERGY' ? 'bg-[#ffbf00]/20 text-[#ffbf00]' : 'bg-[#aa66ff]/20 text-[#aa66ff]'
                  }`}>
                    {asset.type}
                  </div>
                  <div className={`w-2 h-2 rounded-full ${
                    asset.health > 90 ? 'bg-[#00ff41]' : asset.health > 50 ? 'bg-[#ffbf00]' : 'bg-[#ff0040]'
                  } animate-pulse`} />
               </div>
               <h3 className="text-white text-sm font-bold mb-1 group-hover:text-kn-info transition uppercase">{asset.name}</h3>
               <div className="text-[10px] text-gray-500 uppercase tracking-widest">{asset.status}</div>
               
               <div className="mt-6 space-y-2">
                  <div className="flex justify-between text-[9px] font-mono">
                     <span className="text-gray-600">STRUCTURE INTEGRITY</span>
                     <span className="text-white">{asset.health}%</span>
                  </div>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                     <div className="h-full bg-kn-info" style={{ width: `${asset.health}%` }} />
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 border border-kn-hostile/20">
           <h2 className="text-[#ff0040] text-lg font-bold mb-6 uppercase tracking-widest border-l-2 border-[#ff0040] pl-4">Threat Vectors</h2>
           <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {[
                { name: 'CYBER EXPLOIT', risk: 85, color: '#ff0040' },
                { name: 'KINETIC STRIKE', risk: 42, color: '#ffbf00' },
                { name: 'SABOTAGE', risk: 64, color: '#ffbf00' },
                { name: 'EMP SHIELDING', risk: 92, status: 'NOMINAL', color: '#00ff41' },
              ].map(v => (
                <div key={v.name} className="text-center">
                   <div 
                    className="text-2xl font-black mb-2"
                    style={{ color: v.color }}
                   >
                    {v.status || `${v.risk}%`}
                   </div>
                   <div className="text-[9px] text-gray-500 uppercase tracking-[0.2em]">{v.name}</div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
