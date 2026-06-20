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

interface NC2Data {
  hierarchy: CommandNode;
  logs: { time: string; event: string; status: string }[];
  cog_status: { protocol: string; description: string };
}

export default function NuclearC2Page() {
  const { data: nc2Data, loading, error } = useApiData<NC2Data>('/api/nc2/hierarchy', {} as NC2Data);
  const { data: forces, loading: forcesLoading } = useApiData<any[]>('/api/nc2/forces', []);

  const renderNode = (node: CommandNode, level = 0) => (
    <div key={node.id} className="space-y-4">
      <div className={`p-4 border-l-2 bg-white/5 group hover:bg-white/10 transition-all ${
        node.status === 'active' ? 'border-l-[#00ff41]' : node.status === 'degraded' ? 'border-l-[#ffbf00]' : 'border-l-red-500'
      }`} style={{ marginLeft: `${level * 24}px` }}>
        <div className="flex justify-between items-center">
          <div>
            <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest">{node.role}</div>
            <div className="text-sm font-black text-white italic tracking-tighter uppercase group-hover:text-[#00ff41] transition-colors">{node.name}</div>
          </div>
          <div className={`text-[8px] font-black uppercase px-2 py-0.5 border ${
            node.status === 'active' ? 'border-[#00ff41]/30 text-[#00ff41]' : 'border-[#ffbf00]/30 text-[#ffbf00]'
          }`}>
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
        {(loading || forcesLoading) && <div className="text-[#ff0040] animate-pulse font-mono py-2 uppercase text-[10px]">SYNCHRONIZING_STRATEGIC_NODES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">NC2_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="hud-panel p-8 space-y-6">
              <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] border-b border-white/5 pb-2">Command Hierarchy</h3>
              <div className="space-y-6">
                {nc2Data?.hierarchy && renderNode(nc2Data.hierarchy)}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="hud-panel p-6 space-y-4 border border-red-500/20">
                  <h4 className="text-[10px] font-black text-red-500 uppercase tracking-widest leading-none">Strategic Logs</h4>
                  <div className="space-y-3">
                    {nc2Data?.logs?.map((log, i) => (
                      <div key={i} className="flex gap-4 text-[10px] font-mono leading-tight">
                        <span className="text-white/30 shrink-0">{log.time}</span>
                        <span className={log.status === 'warning' ? 'text-[#ffbf00]' : 'text-white/60'}>{log.event}</span>
                      </div>
                    ))}
                  </div>
               </div>
               <div className="hud-panel p-6 space-y-4 border border-[#00e5ff]/20">
                  <h4 className="text-[10px] font-black text-[#00e5ff] uppercase tracking-widest leading-none">COG Protocols</h4>
                  <div className="space-y-2">
                     <div className="text-xl font-black text-white italic tracking-tighter uppercase">{nc2Data?.cog_status?.protocol}</div>
                     <p className="text-[10px] text-white/40 leading-relaxed italic normal-case font-mono">
                        {nc2Data?.cog_status?.description}
                     </p>
                  </div>
               </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="hud-panel p-6 space-y-4 bg-red-500/5 border border-red-500/30">
               <h3 className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] mb-4">Strategic Alert Status</h3>
               <div className="flex flex-col items-center gap-4 py-8 border-y border-red-500/10">
                  <div className="text-6xl font-black text-red-500 animate-pulse italic">DEFCON 3</div>
                  <div className="text-[10px] text-red-500 font-bold uppercase tracking-widest text-center">Increase in Force Readiness Above Normal</div>
               </div>
               <div className="space-y-4 pt-4">
                  <div className="text-[9px] text-white/40 uppercase font-bold">Key Status Metrics</div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <div className="text-[8px] text-white/30 uppercase font-black mb-1">SSBN Patrols</div>
                        <div className="text-sm font-black text-[#00ff41]">ACTIVE (4)</div>
                     </div>
                     <div>
                        <div className="text-[8px] text-white/30 uppercase font-black mb-1">SIOP Sync</div>
                        <div className="text-sm font-black text-[#00ff41]">VALIDATED</div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="hud-panel p-6 space-y-4">
               <h3 className="text-[10px] font-black text-white/40 uppercase tracking-widest">Global Triad Status</h3>
               <div className="space-y-4">
                  {(forces || []).slice(0, 3).map((f, i) => (
                    <div key={i} className="flex justify-between items-center border-b border-white/5 pb-2">
                       <div className="text-xs font-black text-white uppercase italic">{f.country_name}</div>
                       <div className="text-xs font-black text-[#ffbf00] font-mono">{f.estimated_deployed} DEPLOYED</div>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
