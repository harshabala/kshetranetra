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
      <div className={`p-4 border transition-all font-mono ${ node.status === 'active' ? 'border-hairline/30 bg-canvas-card' : node.status === 'degraded' ? 'border-hairline/40 bg-accent-sunset/5' : 'border-hostile/40 bg-hostile/5' }`}
      style={{ marginLeft: `${depth * 20}px` }}>
        <div className="flex justify-between items-start">
          <div>
            <div className="text-[11px] text-body-mid uppercase font-normal leading-none">{node.role}</div>
            <div className="text-lg font-normal text-ink italic tracking-tighter uppercase mt-1">{node.name}</div>
          </div>
          <div className={`text-[11px] font-normal px-1.5 py-0.5 border ${ node.status === 'active' ? 'text-accent-breeze border-hairline/30' : node.status === 'degraded' ? 'text-accent-sunset border-hairline/30' : 'text-hostile border-hostile/30' }`}>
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
      {loading && <div className="text-accent-breeze animate-pulse text-[11px]">SYNCING_C2_HIERARCHY...</div>}
      {error && <div className="text-hostile text-[11px]">C2_INTEL_FAILURE: {error}</div>}

      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="text-xl font-normal text-ink italic tracking-tighter leading-none">Command Structure</h3>
          <p className="text-[11px] text-body-mid mt-1">Classified Hierarchy // Real-Time Node Connectivity Status</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-accent-breeze font-normal animate-pulse">ENCRYPTION: AES-256 ACTIVE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <NodeCard node={hierarchy} depth={0} />
        </div>

        <div className="space-y-6">
          <section className="p-6 border border-hairline bg-canvas relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 text-6xl font-normal text-ink/5 pointer-events-none select-none italic">LOG</div>
            <h4 className="text-xs font-normal text-ink mb-4 tracking-caption-mono-sm leading-none">C2 Integrity Log</h4>
            <div className="space-y-3">
              {logs.map((log, i) => (
                <div key={i} className="flex gap-4 text-[11px] items-start">
                  <span className="text-body-mid">{log.time}</span>
                  <span className={log.status === 'warning' ? 'text-accent-sunset' : 'text-accent-breeze'}>▶ {log.event}</span>
                </div>
              ))}
              {logs.length === 0 && <div className="text-ink/20 italic text-[11px]">No active events recorded.</div>}
            </div>
          </section>

          <section className={`p-6 border bg-opacity-5 ${cog.protocol === 'Standby' ? 'border-hairline/30 bg-accent-sunset' : 'border-hostile/30 bg-hostile'}`}>
            <h4 className={`text-xs font-normal mb-3 leading-none ${cog.protocol === 'Standby' ? 'text-accent-sunset' : 'text-hostile'}`}>
              Continuity of Government (COG): {cog.protocol}
            </h4>
            <p className={`text-[11px] leading-relaxed italic normal-case ${cog.protocol === 'Standby' ? 'text-accent-sunset/70' : 'text-hostile/70'}`}>
              {cog.description}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default C2Hierarchy;
