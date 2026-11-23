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
      <div className="flex justify-between items-center border-b border-hairline pb-2">
        <span className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm leading-none">Global Signal Integrity</span>
        <span className="text-accent-breeze text-[11px]">Encryption: NSA Suit-B (Active)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {commsNodes.map((node, i) => (
          <div key={i} className={`p-4 border bg-canvas-card transition-all relative group ${ node.status === 'compromised' || node.status === 'offline' ? 'border-hostile/30' : 'border-hairline hover:border-white/20' }`}>
            <div className="flex justify-between items-start mb-3">
              <div className="space-y-1">
                <div className="text-[11px] text-body-mid leading-none">{node.type}</div>
                <div className="text-sm font-normal text-ink italic tracking-tighter leading-none">{node.name}</div>
              </div>
              <div className={`w-2 h-2 rounded-full ${ node.status === 'operational' ? 'bg-accent-breeze' : node.status === 'congested' ? 'bg-accent-sunset' : 'bg-hostile' }`} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-[11px] text-body-mid leading-none">Latency</div>
                <div className={`text-xs font-normal ${node.latency > 300 ? 'text-accent-sunset' : 'text-ink'}`}>{node.latency}ms</div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] text-body-mid leading-none">Coverage</div>
                <div className="text-xs font-normal text-ink">{Math.round(node.coverage * 100)}%</div>
              </div>
            </div>

            {node.status === 'compromised' && (
              <div className="absolute inset-0 bg-hostile/10 flex items-center justify-center pointer-events-none">
                <div className="text-[11px] font-normal text-hostile border border-hostile px-1 py-0.5 animate-pulse">INTEGRITY BREACH</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-3 bg-white/5 border border-hairline text-[11px] text-body-mid italic leading-relaxed">
        System wide health is calculated across 48 non-classified gateways. Signal jamming in the 1-2GHz S-band is currently affecting regional satellite downlinks in contested theaters.
      </div>
    </div>
  );
};

export default CommsStatusPanel;
