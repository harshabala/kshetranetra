'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface CommandNode {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'degraded' | 'offline';
  subordinates?: CommandNode[];
}

interface C2Data {
  hierarchy: CommandNode;
  logs: { time: string; event: string; status: string }[];
}

export default function CommandControlPage() {
  const { data: c2Data, loading, error, apiError, isDemoData } = useApiData<C2Data>('/api/command-control', {} as C2Data);

  const renderNode = (node: CommandNode, level = 0) => (
    <div key={node.id} className="space-y-4">
      <div className={`p-4 border border-white/5 bg-white/2 hover:bg-white/5 transition-all group ${
        node.status === 'active' ? 'border-l-2 border-l-hud-green' : 'border-l-2 border-l-hud-amber'
      }`} style={{ marginLeft: `${level * 32}px` }}>
        <div className="flex justify-between items-center">
          <div>
            <div className="text-[10px] text-white/30 font-mono uppercase tracking-widest">{node.role}</div>
            <div className="text-sm font-black text-white italic tracking-tighter uppercase group-hover:text-hud-green transition-colors">{node.name}</div>
          </div>
          <div className={`text-[8px] font-black uppercase px-2 py-0.5 border ${
            node.status === 'active' ? 'border-hud-green/30 text-hud-green' : 'border-hud-amber/30 text-hud-amber'
          }`}>
            {node.status}
          </div>
        </div>
      </div>
      {node.subordinates?.map(sub => renderNode(sub, level + 1))}
    </div>
  );

  return (
    <PageWrapper title="COMMAND & CONTROL (C2)" subtitle="GLOBAL HIERARCHY // OPERATIONAL READINESS // TASK FORCE ASSIGNMENTS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-hud-green animate-pulse font-mono py-2 uppercase text-[10px]">VERIFYING_COMMAND_LINES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">C2_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
             <div className="hud-panel p-8">
                <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] border-b border-white/5 pb-2 mb-6">Chain of Command</h3>
                <div className="space-y-6">
                   {c2Data?.hierarchy && renderNode(c2Data.hierarchy)}
                </div>
             </div>
          </div>

          <div className="space-y-8">
             <div className="hud-panel p-6 space-y-4">
                <h3 className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none">C2 Activity Logs</h3>
                <div className="space-y-3">
                  {c2Data?.logs?.map((log, i) => (
                    <div key={i} className="flex gap-4 text-[10px] font-mono leading-tight">
                      <span className="text-hud-green shrink-0">[{log.time}]</span>
                      <span className={log.status === 'warning' ? 'text-hud-amber' : 'text-white/60'}>{log.event}</span>
                    </div>
                  ))}
                </div>
             </div>

             <div className="bg-hud-green/5 border border-hud-green/20 p-6 rounded-lg">
                <h4 className="text-[10px] font-black text-hud-green uppercase tracking-[0.2em] mb-2">C2 Integrity Report</h4>
                <p className="text-[10px] text-white/50 leading-relaxed italic">
                  Command and control stability remains within nominal parameters. The degradation in INDOPACOM data links is being mitigated via secondary satellite uplinks. All subordinate task forces have confirmed positive control. Continuity of operations (COOP) plans are synchronized across all regions.
                </p>
             </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
