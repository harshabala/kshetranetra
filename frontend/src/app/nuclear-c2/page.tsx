'use client';

import React from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface CommandNode {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'degraded' | 'offline';
  subordinates?: CommandNode[];
}

interface NC2Data {
  hierarchy: CommandNode;
  logs: { time: string; event: string; status: string }[];
  cog_status: { protocol: string; description: string };
}

export default function NuclearC2Page() {
  const { data: nc2Data, loading, error, refetch } = useApiData<NC2Data>('/api/nc2/hierarchy', {} as NC2Data);
  const { data: forces, loading: forcesLoading } = useApiData<any[]>('/api/nc2/forces', []);

  const renderNode = (node: CommandNode, level = 0) => (
    <div key={node.id} className="space-y-4">
      <div className={`p-4 border-l-2 bg-white/5 group hover:bg-white/10 transition-all ${ node.status === 'active' ? 'border-l-accent-breeze' : node.status === 'degraded' ? 'border-l-accent-sunset' : 'border-l-hostile' }`} style={{ marginLeft: `${level * 24}px` }}>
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
    <PageWrapper title="NUCLEAR COMMAND & CONTROL" subtitle="NC2 ARCHITECTURE // STRATEGIC LAUNCH AUTHORITY // CONTINUITY OF GOVERNMENT">
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {/* Flagship states matching War Room quality */}
        {(loading || forcesLoading) && (
          <div className="mb-6">
            <div className="hud-panel p-6 text-center">
              <div className="text-ink animate-pulse font-mono text-sm tracking-[3px]">SYNCHRONIZING STRATEGIC NODES • NC2 FEED</div>
            </div>
          </div>
        )}
        {error && (
          <div className="hud-panel p-6 border border-hostile/30 bg-hostile/5 mb-6 flex items-center justify-between">
            <div>
              <div className="hud-kicker text-hostile">NC2 LINK FAILURE</div>
              <div className="text-sm mt-1 text-ink/80 font-mono">{error}</div>
            </div>
            <button onClick={refetch} className="px-4 py-1.5 text-xs border border-hostile/40 rounded tracking-caption-mono-sm hover:bg-hostile/10">RETRY FEED</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="hud-panel p-8 space-y-6">
              <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm border-b border-hairline pb-2">Command Hierarchy</h3>
              <div className="space-y-6">
                {nc2Data?.hierarchy && renderNode(nc2Data.hierarchy)}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="hud-panel p-6 space-y-4 border border-hostile/20">
                  <h4 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm leading-none">Strategic Logs</h4>
                  <div className="space-y-3">
                    {nc2Data?.logs?.map((log, i) => (
                      <div key={i} className="flex gap-4 text-[11px] font-mono leading-tight">
                        <span className="text-body-mid shrink-0">{log.time}</span>
                        <span className={log.status === 'warning' ? 'text-accent-sunset' : 'text-ink/60'}>{log.event}</span>
                      </div>
                    ))}
                  </div>
               </div>
               <div className="hud-panel p-6 space-y-4 border border-accent-twilight/20">
                  <h4 className="text-[11px] font-normal text-accent-twilight uppercase tracking-caption-mono-sm leading-none">COG Protocols</h4>
                  <div className="space-y-2">
                     <div className="text-xl font-normal text-ink italic tracking-tighter uppercase">{nc2Data?.cog_status?.protocol}</div>
                     <p className="text-[11px] text-body-mid leading-relaxed italic normal-case font-mono">
                        {nc2Data?.cog_status?.description}
                     </p>
                  </div>
               </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="hud-panel p-6 space-y-4 bg-hostile/5 border border-hostile/30">
               <h3 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm mb-4">Strategic Alert Status</h3>
               <div className="flex flex-col items-center gap-4 py-8 border-y border-hostile/10">
                  <div className="text-6xl font-normal text-hostile animate-pulse italic">DEFCON 3</div>
                  <div className="text-[11px] text-hostile font-normal uppercase tracking-caption-mono-sm text-center">Increase in Force Readiness Above Normal</div>
               </div>
               <div className="space-y-4 pt-4">
                  <div className="text-[11px] text-body-mid uppercase font-normal">Key Status Metrics</div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <div className="text-[11px] text-body-mid uppercase font-normal mb-1">SSBN Patrols</div>
                        <div className="text-sm font-normal text-ink">ACTIVE (4)</div>
                     </div>
                     <div>
                        <div className="text-[11px] text-body-mid uppercase font-normal mb-1">SIOP Sync</div>
                        <div className="text-sm font-normal text-ink">VALIDATED</div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="hud-panel p-6 space-y-4">
               <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Global Triad Status</h3>
               <div className="space-y-4">
                  {(forces || []).slice(0, 3).map((f, i) => (
                    <div key={i} className="flex justify-between items-center border-b border-hairline pb-2">
                       <div className="text-xs font-normal text-ink uppercase italic">{f.country_name}</div>
                       <div className="text-xs font-normal text-accent-sunset font-mono">{f.estimated_deployed} DEPLOYED</div>
                    </div>
                  ))}
               </div>
            </div>

            {/* sdd-2: Premium integration with Live War Room hero */}
            <div className="hud-panel p-6 border border-hairline">
              <div className="hud-kicker text-accent-sunset tracking-[2px] mb-2">LIVE SIMULATION FEED</div>
              <div className="font-normal text-ink mb-2">Inject NC2 Posture into War Room</div>
              <p className="text-sm text-ink/70 mb-4">Current command hierarchy and COG status can seed world_state for escalation and continuity-of-government simulations.</p>
              <Link 
                href="/war-room?prompt=NC2 posture under DEFCON 3: Model escalation pathways and continuity of government execution if primary C2 nodes are degraded. Focus on SIOP synchronization, SSBN survivability, and decision timelines using live seed data." 
                className="block w-full text-center px-5 py-3 rounded-sm border-2 border-ink hover:bg-primary hover:text-black text-accent-sunset text-sm font-normal tracking-[1.5px] transition"
              >
                LAUNCH WAR ROOM • NC2 ESCALATION SCENARIO
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
