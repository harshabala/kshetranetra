'use client';

import React from 'react';

interface CommsNode {
  name: string;
  type: 'Satellite' | 'Undersea Cable' | 'HF Radio' | 'Data Link';
  status: 'operational' | 'congested' | 'compromised' | 'offline';
  latency: number;
  coverage: number;
}

const commsNodes: CommsNode[] = [
  { name: 'AEHF-1 (Milstar III)', type: 'Satellite', status: 'operational', latency: 240, coverage: 0.98 },
  { name: 'Trans-Atlantic Express', type: 'Undersea Cable', status: 'operational', latency: 65, coverage: 1.0 },
  { name: 'Link-16 (NATO Standard)', type: 'Data Link', status: 'congested', latency: 12, coverage: 0.85 },
  { name: 'HF-ALE Global Net', type: 'HF Radio', status: 'operational', latency: 450, coverage: 0.70 },
  { name: 'South China Sea Fiber-2', type: 'Undersea Cable', status: 'compromised', latency: 0, coverage: 0.20 },
  { name: 'Starshield (Low Earth)', type: 'Satellite', status: 'operational', latency: 35, coverage: 0.95 }
];

const CommsStatusPanel: React.FC = () => {
  return (
    <div className="font-mono text-sm uppercase space-y-4">
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <span className="text-white/40 text-[10px] font-bold tracking-widest leading-none">Global Signal Integrity</span>
        <span className="text-[#00e5ff] text-[9px]">Encryption: NSA Suit-B (Active)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {commsNodes.map((node, i) => (
          <div key={i} className={`p-4 border bg-[#111] transition-all relative group ${
            node.status === 'compromised' || node.status === 'offline' ? 'border-[#ff0040]/30' : 'border-white/5 hover:border-white/20'
          }`}>
            <div className="flex justify-between items-start mb-3">
              <div className="space-y-1">
                <div className="text-[9px] text-white/30 leading-none">{node.type}</div>
                <div className="text-sm font-black text-white italic tracking-tighter leading-none">{node.name}</div>
              </div>
              <div className={`w-2 h-2 rounded-full ${
                node.status === 'operational' ? 'bg-[#00ff41]' :
                node.status === 'congested' ? 'bg-[#ffbf00]' : 'bg-[#ff0040]'
              }`} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-[8px] text-white/40 leading-none">Latency</div>
                <div className={`text-xs font-bold ${node.latency > 300 ? 'text-[#ffbf00]' : 'text-white'}`}>{node.latency}ms</div>
              </div>
              <div className="space-y-1">
                <div className="text-[8px] text-white/40 leading-none">Coverage</div>
                <div className="text-xs font-bold text-white">{Math.round(node.coverage * 100)}%</div>
              </div>
            </div>

            {node.status === 'compromised' && (
              <div className="absolute inset-0 bg-[#ff0040]/10 flex items-center justify-center pointer-events-none">
                <div className="text-[8px] font-black text-[#ff0040] border border-[#ff0040] px-1 py-0.5 animate-pulse">INTEGRITY BREACH</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-3 bg-white/5 border border-white/10 text-[9px] text-white/40 italic leading-relaxed">
        System wide health is calculated across 48 non-classified gateways. Signal jamming in the 1-2GHz S-band is currently affecting regional satellite downlinks in contested theaters.
      </div>
    </div>
  );
};

export default CommsStatusPanel;
