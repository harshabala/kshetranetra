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
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <span className="text-white/40 text-[10px] font-bold tracking-widest leading-none">Diplomatic Erosion Index // Multi-Lateral Integrity</span>
        <span className="text-[#ffbf00] text-[9px] font-black">UN_OVERSIGHT: ACTIVE</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {treaties.map((treaty, i) => (
          <div key={i} className={`p-5 border bg-[#111] transition-all relative overflow-hidden ${
            treaty.integrity_score < 0.5 ? 'border-[#ff0040]/30' : 'border-white/5 hover:border-white/20'
          }`}>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="space-y-1">
                <div className="text-[9px] text-[#ffbf00] font-bold leading-none">{treaty.type}</div>
                <div className="text-lg font-black text-white italic tracking-tighter leading-none">{treaty.name}</div>
              </div>
              <div className="text-right">
                <div className="text-[8px] text-white/30 uppercase leading-none mb-1">Integrity Score</div>
                <div className={`text-xl font-black ${
                  treaty.integrity_score < 0.5 ? 'text-[#ff0040]' :
                  treaty.integrity_score < 0.8 ? 'text-[#ffbf00]' : 'text-[#00ff41]'
                }`}>{Math.round(treaty.integrity_score * 100)}%</div>
              </div>
            </div>

            <div className="space-y-4 relative z-10">
              <div className="bg-white/5 h-1 w-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    treaty.integrity_score < 0.5 ? 'bg-[#ff0040]' :
                    treaty.integrity_score < 0.8 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                  }`}
                  style={{ width: `${treaty.integrity_score * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-6 text-[10px]">
                <div className="space-y-1">
                  <div className="text-white/30 font-bold uppercase tracking-tighter">Signatories</div>
                  <div className="text-white font-bold">{treaty.signatories} NATIONS</div>
                </div>
                <div className="space-y-1">
                  <div className="text-white/30 font-bold uppercase tracking-tighter">Last Breach</div>
                  <div className={`font-bold ${treaty.last_major_breach.includes('Active') ? 'text-[#ff0040]' : 'text-white/60'}`}>
                    {treaty.last_major_breach}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 border-t border-white/5">
                {treaty.key_nodes.map(node => (
                  <span key={node} className="px-1.5 py-0.5 bg-white/5 text-[8px] text-white/40 border border-white/10 uppercase tracking-tighter">
                    {node}
                  </span>
                ))}
              </div>
            </div>

            <div className="absolute top-0 right-0 p-4 pointer-events-none opacity-[0.02]">
              <div className="text-[120px] font-black text-white leading-none italic">{treaty.id}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white/5 border border-white/10 text-[9px] text-white/40 italic leading-relaxed normal-case">
        Diplomatic integrity is modeled based on state declarations vs verified intelligence reports. Low integrity scores indicate a "hollow treaty" where signatories are actively preparing for multi-domain violations.
      </div>
    </div>
  );
};

export default TreatyIntegrity;
