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
      <div className={`p-4 border border-hairline bg-white/2 hover:bg-canvas-soft transition-all group ${ node.status === 'active' ? 'border-l-2 border-l-accent-breeze' : 'border-l-2 border-l-accent-sunset' }`} style={{ marginLeft: `${level * 32}px` }}>
        <div className="flex justify-between items-center">
          <div>
            <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{node.role}</div>
            <div className="text-sm font-normal text-ink italic tracking-tighter uppercase group-hover:text-ink transition-colors">{node.name}</div>
          </div>
          <div className={`text-[11px] font-normal uppercase px-2 py-0.5 border ${ node.status === 'active' ? 'border-hairline text-ink' : 'border-accent-sunset/30 text-accent-sunset' }`}>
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
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">VERIFYING_COMMAND_LINES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">C2_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
             <div className="hud-panel p-8">
                <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm border-b border-hairline pb-2 mb-6">Chain of Command</h3>
                <div className="space-y-6">
                   {c2Data?.hierarchy && renderNode(c2Data.hierarchy)}
                </div>
             </div>
          </div>

          <div className="space-y-8">
             <div className="hud-panel p-6 space-y-4">
                <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm leading-none">C2 Activity Logs</h3>
                <div className="space-y-3">
                  {c2Data?.logs?.map((log, i) => (
                    <div key={i} className="flex gap-4 text-[11px] font-mono leading-tight">
                      <span className="text-ink shrink-0">[{log.time}]</span>
                      <span className={log.status === 'warning' ? 'text-accent-sunset' : 'text-ink/60'}>{log.event}</span>
                    </div>
                  ))}
                </div>
             </div>

             <div className="bg-accent-breeze/5 border border-accent-breeze/20 p-6 rounded-sm">
                <h4 className="text-[11px] font-normal text-ink uppercase tracking-caption-mono-sm mb-2">C2 Integrity Report</h4>
                <p className="text-[11px] text-body-mid leading-relaxed italic">
                  Command and control stability remains within nominal parameters. The degradation in INDOPACOM data links is being mitigated via secondary satellite uplinks. All subordinate task forces have confirmed positive control. Continuity of operations (COOP) plans are synchronized across all regions.
                </p>
             </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
