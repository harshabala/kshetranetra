'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Treaty {
  id: string;
  name: string;
  type: string;
  signatories: number;
  last_major_breach: string;
  integrity_score: number;
  key_nodes: string[];
}

export default function TreatiesPage() {
  const { data: treaties, loading, error, apiError, isDemoData } = useApiData<Treaty[]>('/api/treaties', []);

  return (
    <PageWrapper title="GLOBAL STRATEGIC TREATIES" subtitle="INTERNATIONAL ACCORDS // NON-PROLIFERATION // ARMS CONTROL MONITORING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-cyan-400 animate-pulse font-mono py-2 uppercase text-[10px]">ANALYZING_DIPLOMATIC_FRAMEWORKS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">DIPLOMACY_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(treaties || []).map((treaty) => (
            <div key={treaty.id} className="hud-panel p-6 space-y-4 border border-white/10 hover:border-cyan-500/30 transition-all group">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[8px] text-white/30 uppercase font-black">{treaty.type} Framework</div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-cyan-400 transition-colors leading-none">
                      {treaty.name}
                    </h3>
                  </div>
                  <div className="text-right">
                     <div className="text-[8px] text-white/30 uppercase font-black">Integrity</div>
                     <div className={`text-sm font-black font-mono ${
                       treaty.integrity_score > 0.7 ? 'text-[#00ff41]' : 
                       treaty.integrity_score > 0.5 ? 'text-[#ffbf00]' : 'text-red-500'
                     }`}>
                       {(treaty.integrity_score * 100).toFixed(0)}%
                     </div>
                  </div>
               </div>

               <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-1000 ${
                    treaty.integrity_score > 0.7 ? 'bg-[#00ff41]' : 
                    treaty.integrity_score > 0.5 ? 'bg-[#ffbf00]' : 'bg-red-500'
                  }`} style={{ width: `${treaty.integrity_score * 100}%` }} />
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between text-[9px] font-mono uppercase tracking-tighter">
                    <span className="text-white/40">Signatories:</span>
                    <span className="text-white/80">{treaty.signatories} Nations</span>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono uppercase tracking-tighter">
                    <span className="text-white/40">Last Breach:</span>
                    <span className="text-red-500/80">{treaty.last_major_breach}</span>
                  </div>
               </div>

               <div className="pt-2 border-t border-white/5">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Key Oversight Nodes</div>
                  <div className="flex flex-wrap gap-2">
                     {treaty.key_nodes.map((node, ni) => (
                       <span key={ni} className="px-1.5 py-0.5 bg-cyan-500/5 border border-cyan-500/10 text-[8px] text-cyan-400/60 uppercase font-mono">
                         {node}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-red-500/5 border border-red-500/20 p-6 rounded-lg flex gap-6 items-center">
            <div className="w-10 h-10 border border-red-500/20 flex items-center justify-center shrink-0">
               <div className="text-xl text-red-500 font-black animate-pulse">!</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] mb-1">Diplomatic Erosion Warning</h4>
              <p className="text-[10px] text-red-500/70 leading-relaxed italic">
                Strategic stability is increasingly compromised as major powers suspend participation in landmark arms control agreements. The integrity of the Outer Space Treaty and NPT is currently at historic lows, increasing the risk of miscalculation and uncontrolled escalation. Passive monitoring of 'gray zone' violations is critical for establishing early warning of treaty collapse.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
