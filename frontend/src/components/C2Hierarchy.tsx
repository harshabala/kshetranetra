'use client';

import React from 'react';
import { useApiData } from '@/hooks/useApiData';

interface CommandNode {
  id: string;
  name: string;
  role: string;
  subordinates?: CommandNode[];
  status: 'active' | 'degraded' | 'offline';
  location?: string;
}

interface C2Data {
  hierarchy: CommandNode;
  logs: Array<{ time: string; event: string; status: string }>;
  cog_status: { protocol: string; description: string };
}

const FALLBACK_HIERARCHY: CommandNode = {
  id: 'nca',
  name: 'National Command Authority',
  role: 'Strategic Decision Center',
  status: 'active',
  subordinates: [
    {
      id: 'stratcom',
      name: 'STRATCOM',
      role: 'Nuclear & Global Strike',
      status: 'active',
      subordinates: [
        { id: 'tf_124', name: 'Task Force 124', role: 'TACAMO / Comms', status: 'active' },
        { id: 'afgsc', name: 'Air Force Global Strike', role: 'Bomber/ICBM Force', status: 'active' }
      ]
    },
    {
      id: 'indopacom',
      name: 'INDOPACOM',
      role: 'Indo-Pacific Theater',
      status: 'degraded',
      subordinates: [
        { id: '7th_fleet', name: '7th Fleet', role: 'Naval Operations', status: 'active' },
        { id: 'usfj', name: 'US Forces Japan', role: 'Regional Command', status: 'active' }
      ]
    }
  ]
};

const NodeCard: React.FC<{ node: CommandNode, depth: number }> = ({ node, depth }) => {
  return (
    <div className="space-y-4">
      <div className={`p-4 border transition-all font-mono ${
        node.status === 'active' ? 'border-[#00ff41]/30 bg-[#111]' :
        node.status === 'degraded' ? 'border-[#ffbf00]/40 bg-[#ffbf00]/5' : 'border-[#ff0040]/40 bg-[#ff0040]/5'
      }`}
      style={{ marginLeft: `${depth * 20}px` }}>
        <div className="flex justify-between items-start">
          <div>
            <div className="text-[10px] text-white/30 uppercase font-black leading-none">{node.role}</div>
            <div className="text-lg font-black text-white italic tracking-tighter uppercase mt-1">{node.name}</div>
          </div>
          <div className={`text-[9px] font-black px-1.5 py-0.5 border ${
            node.status === 'active' ? 'text-[#00ff41] border-[#00ff41]/30' :
            node.status === 'degraded' ? 'text-[#ffbf00] border-[#ffbf00]/30' : 'text-[#ff0040] border-[#ff0040]/30'
          }`}>
            {node.status.toUpperCase()}
          </div>
        </div>
      </div>
      {node.subordinates?.map(sub => (
        <NodeCard key={sub.id} node={sub} depth={depth + 1} />
      ))}
    </div>
  );
};

const C2Hierarchy: React.FC = () => {
  const { data, loading, error } = useApiData<C2Data>('/api/command-control', {
    hierarchy: FALLBACK_HIERARCHY,
    logs: [],
    cog_status: { protocol: 'N/A', description: 'Uplink synchronization required.' }
  });

  const hierarchy = data?.hierarchy || FALLBACK_HIERARCHY;
  const logs = data?.logs || [];
  const cog = data?.cog_status || { protocol: 'N/A', description: 'Uplink synchronization required.' };

  return (
    <div className="font-mono text-sm uppercase space-y-8">
      {loading && <div className="text-[#00ff41] animate-pulse text-[10px]">SYNCING_C2_HIERARCHY...</div>}
      {error && <div className="text-[#ff0040] text-[10px]">C2_INTEL_FAILURE: {error}</div>}

      <div className="flex justify-between items-center border-b border-white/5 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter leading-none">Command Structure</h3>
          <p className="text-[10px] text-white/30 mt-1">Classified Hierarchy // Real-Time Node Connectivity Status</p>
        </div>
        <div className="text-right">
          <div className="text-[9px] text-[#00ff41] font-bold animate-pulse">ENCRYPTION: AES-256 ACTIVE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <NodeCard node={hierarchy} depth={0} />
        </div>

        <div className="space-y-6">
          <section className="p-6 border border-white/10 bg-[#0a0a0a] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 text-6xl font-black text-white/5 pointer-events-none select-none italic">LOG</div>
            <h4 className="text-xs font-bold text-white mb-4 tracking-widest leading-none">C2 Integrity Log</h4>
            <div className="space-y-3">
              {logs.map((log, i) => (
                <div key={i} className="flex gap-4 text-[10px] items-start">
                  <span className="text-white/30">{log.time}</span>
                  <span className={log.status === 'warning' ? 'text-[#ffbf00]' : 'text-[#00ff41]'}>▶ {log.event}</span>
                </div>
              ))}
              {logs.length === 0 && <div className="text-white/20 italic text-[10px]">No active events recorded.</div>}
            </div>
          </section>

          <section className={`p-6 border bg-opacity-5 ${cog.protocol === 'Standby' ? 'border-[#ffbf00]/30 bg-[#ffbf00]' : 'border-[#ff0040]/30 bg-[#ff0040]'}`}>
            <h4 className={`text-xs font-bold mb-3 leading-none ${cog.protocol === 'Standby' ? 'text-[#ffbf00]' : 'text-[#ff0040]'}`}>
              Continuity of Government (COG): {cog.protocol}
            </h4>
            <p className={`text-[10px] leading-relaxed italic normal-case ${cog.protocol === 'Standby' ? 'text-[#ffbf00]/70' : 'text-[#ff0040]/70'}`}>
              {cog.description}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default C2Hierarchy;
