'use client';

import React from 'react';

interface Treaty {
  id: string;
  name: string;
  type: string;
  signatories: number;
  last_major_breach: string;
  integrity_score: number;
  key_nodes: string[];
}

interface Props {
  treaties: Treaty[];
}

const TreatyIntegrity: React.FC<Props> = ({ treaties }) => {
  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex justify-between items-center border-b border-hairline pb-2">
        <span className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm leading-none">Diplomatic Erosion Index // Multi-Lateral Integrity</span>
        <span className="text-accent-sunset text-[11px] font-normal">UN_OVERSIGHT: ACTIVE</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {treaties.map((treaty, i) => (
          <div key={i} className={`p-5 border bg-canvas-card transition-all relative overflow-hidden ${ treaty.integrity_score < 0.5 ? 'border-hostile/30' : 'border-hairline hover:border-white/20' }`}>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="space-y-1">
                <div className="text-[11px] text-accent-sunset font-normal leading-none">{treaty.type}</div>
                <div className="text-lg font-normal text-ink italic tracking-tighter leading-none">{treaty.name}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-body-mid uppercase leading-none mb-1">Integrity Score</div>
                <div className={`text-xl font-normal ${ treaty.integrity_score < 0.5 ? 'text-hostile' : treaty.integrity_score < 0.8 ? 'text-accent-sunset' : 'text-accent-breeze' }`}>{Math.round(treaty.integrity_score * 100)}%</div>
              </div>
            </div>

            <div className="space-y-4 relative z-10">
              <div className="bg-white/5 h-1 w-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${ treaty.integrity_score < 0.5 ? 'bg-hostile' : treaty.integrity_score < 0.8 ? 'bg-accent-sunset' : 'bg-accent-breeze' }`}
                  style={{ width: `${treaty.integrity_score * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-6 text-[11px]">
                <div className="space-y-1">
                  <div className="text-body-mid font-normal uppercase tracking-tighter">Signatories</div>
                  <div className="text-ink font-normal">{treaty.signatories} NATIONS</div>
                </div>
                <div className="space-y-1">
                  <div className="text-body-mid font-normal uppercase tracking-tighter">Last Breach</div>
                  <div className={`font-normal ${treaty.last_major_breach.includes('Active') ? 'text-hostile' : 'text-ink/60'}`}>
                    {treaty.last_major_breach}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 border-t border-hairline">
                {treaty.key_nodes.map(node => (
                  <span key={node} className="px-1.5 py-0.5 bg-white/5 text-[11px] text-body-mid border border-hairline uppercase tracking-tighter">
                    {node}
                  </span>
                ))}
              </div>
            </div>

            <div className="absolute top-0 right-0 p-4 pointer-events-none opacity-[0.02]">
              <div className="text-[120px] font-normal text-ink leading-none italic">{treaty.id}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white/5 border border-hairline text-[11px] text-body-mid italic leading-relaxed normal-case">
        Diplomatic integrity is modeled based on state declarations vs verified intelligence reports. Low integrity scores indicate a "hollow treaty" where signatories are actively preparing for multi-domain violations.
      </div>
    </div>
  );
};

export default TreatyIntegrity;
