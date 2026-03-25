'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import CyberAttackMap from '@/components/CyberAttackMap';

export default function CyberWarfarePage() {
  return (
    <PageWrapper title="CYBER WARFARE OPERATIONS" subtitle="OFFENSIVE & DEFENSIVE OPERATION PLANNING">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'ACTIVE THREATS', value: '12', color: '#ff0040' },
            { label: 'CRITICAL SEVERITY', value: '5', color: '#ffbf00' },
            { label: 'TOP ACTOR', value: 'APT-41', color: '#00e5ff' },
            { label: 'SYSTEM HEALTH', value: '92%', color: '#00ff41' },
          ].map((s) => (
            <div key={s.label} className="hud-panel p-6 border border-white/10 text-center">
              <div className="text-[10px] text-gray-500 tracking-widest uppercase mb-2">{s.label}</div>
              <div className="text-2xl font-bold font-mono" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 bg-black/40 border border-white/5">
           <h2 className="text-white text-lg font-bold mb-6 uppercase tracking-widest border-l-2 border-kn-hostile pl-4">Network Threat Matrix</h2>
           <CyberAttackMap />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="hud-panel p-6 border border-kn-info/20">
              <h3 className="text-kn-info text-sm font-bold mb-4 uppercase tracking-widest">Offensive Vectors</h3>
              <ul className="space-y-3 text-xs font-mono text-gray-400">
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>SCADA Vulnerability Scan</span> <span className="text-[#00ff41]">READY</span></li>
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>Zero-Day Deployment</span> <span className="text-kn-warning">AUTHORIZED</span></li>
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>DDoS Swarm Control</span> <span className="text-gray-600">INACTIVE</span></li>
              </ul>
           </div>
           <div className="hud-panel p-6 border border-kn-friendly/20">
              <h3 className="text-kn-friendly text-sm font-bold mb-4 uppercase tracking-widest">Defensive Protocols</h3>
              <ul className="space-y-3 text-xs font-mono text-gray-400">
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>Air-Gap integrity</span> <span className="text-[#00ff41]">NOMINAL</span></li>
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>Encrypted Redundancy</span> <span className="text-[#00ff41]">ACTIVE</span></li>
                 <li className="flex justify-between border-b border-white/5 pb-2"><span>Firewall Burst Mode</span> <span className="text-gray-600">STANDBY</span></li>
              </ul>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
