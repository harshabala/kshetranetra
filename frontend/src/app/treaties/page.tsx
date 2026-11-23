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
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">ANALYZING_DIPLOMATIC_FRAMEWORKS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">DIPLOMACY_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(treaties || []).map((treaty) => (
            <div key={treaty.id} className="hud-panel p-6 space-y-4 border border-hairline hover:border-hairline transition-all group">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[11px] text-body-mid uppercase font-normal">{treaty.type} Framework</div>
                    <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors leading-none">
                      {treaty.name}
                    </h3>
                  </div>
                  <div className="text-right">
                     <div className="text-[11px] text-body-mid uppercase font-normal">Integrity</div>
                     <div className={`text-sm font-normal font-mono ${ treaty.integrity_score > 0.7 ? 'text-ink' : treaty.integrity_score > 0.5 ? 'text-accent-sunset' : 'text-hostile' }`}>
                       {(treaty.integrity_score * 100).toFixed(0)}%
                     </div>
                  </div>
               </div>

               <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-1000 ${ treaty.integrity_score > 0.7 ? 'bg-accent-breeze' : treaty.integrity_score > 0.5 ? 'bg-accent-sunset' : 'bg-hostile' }`} style={{ width: `${treaty.integrity_score * 100}%` }} />
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between text-[11px] font-mono uppercase tracking-tighter">
                    <span className="text-body-mid">Signatories:</span>
                    <span className="text-ink/80">{treaty.signatories} Nations</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-mono uppercase tracking-tighter">
                    <span className="text-body-mid">Last Breach:</span>
                    <span className="text-hostile/80">{treaty.last_major_breach}</span>
                  </div>
               </div>

               <div className="pt-2 border-t border-hairline">
                  <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Key Oversight Nodes</div>
                  <div className="flex flex-wrap gap-2">
                     {treaty.key_nodes.map((node, ni) => (
                       <span key={ni} className="px-1.5 py-0.5 bg-accent-breeze/5 border border-hairline/10 text-[11px] text-accent-breeze/60 uppercase font-mono">
                         {node}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-hostile/5 border border-hostile/20 p-6 rounded-sm flex gap-6 items-center">
            <div className="w-10 h-10 border border-hostile/20 flex items-center justify-center shrink-0">
               <div className="text-xl text-hostile font-normal animate-pulse">!</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm mb-1">Diplomatic Erosion Warning</h4>
              <p className="text-[11px] text-hostile/70 leading-relaxed italic">
                Strategic stability is increasingly compromised as major powers suspend participation in landmark arms control agreements. The integrity of the Outer Space Treaty and NPT is currently at historic lows, increasing the risk of miscalculation and uncontrolled escalation. Passive monitoring of 'gray zone' violations is critical for establishing early warning of treaty collapse.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
