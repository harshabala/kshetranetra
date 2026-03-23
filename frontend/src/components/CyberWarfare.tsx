'use client';

import React from 'react';

export interface AptGroup {
  name: string;
  aliases: string[];
  targets: string[];
}

export interface Incident {
  year: number;
  name: string;
  description: string;
}

export interface CyberCapability {
  country_code: string;
  tier: number; // 1-4
  cyber_command_name: string;
  offensive: {
    apt_groups: AptGroup[];
    capability_areas: string[];
  };
  defensive: {
    cert_name: string;
    protection_level: string;
  };
  notable_incidents: Incident[];
}

export interface CyberWarfareProps {
  capabilities: CyberCapability[];
}

export default function CyberWarfare({ capabilities }: CyberWarfareProps) {
  // Sort by tier ascending (1 is best), then alphabetical
  const sortedCaps = [...capabilities].sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.country_code.localeCompare(b.country_code);
  });

  const getTierBadge = (tier: number) => {
    switch(tier) {
      case 1: return { label: 'TIER 1 (APEX)', colors: 'bg-[#ffbf00]/10 border-[#ffbf00] text-[#ffbf00]', glow: 'shadow-[0_0_10px_#ffbf00]' };
      case 2: return { label: 'TIER 2 (ADVANCED)', colors: 'bg-gray-300/10 border-gray-400 text-gray-300', glow: '' };
      case 3: return { label: 'TIER 3 (EMERGING)', colors: 'bg-[#b08d57]/10 border-[#b08d57] text-[#b08d57]', glow: '' };
      case 4: return { label: 'TIER 4 (BASIC)', colors: 'bg-gray-800/50 border-gray-700 text-gray-500', glow: '' };
      default: return { label: `TIER ${tier}`, colors: 'border-white text-white', glow: '' };
    }
  };

  return (
    <div className="bg-[#0a0a0a] border border-[#00ff41]/20 rounded-md p-6 font-mono text-[#00ff41] max-w-6xl mx-auto w-full">
      <h2 className="text-3xl font-bold mb-8 tracking-widest border-b border-[#00ff41]/30 pb-4 shadow-[0_1px_10px_rgba(0,255,65,0.1)] flex items-center gap-3">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
          <path d="M4 17L10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
        NETWORK OPERATIONS & EXPLOITATION
      </h2>

      <div className="grid grid-cols-1 gap-8">
        {sortedCaps.map((cap) => {
          const badge = getTierBadge(cap.tier);
          
          return (
            <div key={cap.country_code} className="bg-black border border-[#00ff41]/10 rounded-lg p-5 flex flex-col md:flex-row gap-6 relative overflow-hidden group hover:border-[#00ff41]/40 transition-colors">
              
              {/* Scanline effect background */}
              <div className="absolute inset-0 pointer-events-none opacity-5 group-hover:opacity-10 transition-opacity" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, #00ff41 2px, #00ff41 4px)' }}></div>

              {/* Left Column: Identify */}
              <div className="md:w-1/4 flex flex-col items-start border-r border-[#00ff41]/10 pr-4">
                <div className="flex justify-between w-full items-start mb-2">
                  <h3 className="text-4xl font-black text-white">{cap.country_code}</h3>
                </div>
                <div className={`px-2 py-1 text-xs font-bold border rounded uppercase mb-4 ${badge.colors} ${badge.glow}`}>
                  {badge.label}
                </div>
                <div className="text-xs text-[#00ff41]/70 mb-1">COMMAND STRUCTURE:</div>
                <div className="text-sm font-bold text-gray-300">{cap.cyber_command_name || 'UNKNOWN'}</div>
                
                <div className="mt-auto pt-6 w-full">
                   <div className="text-[10px] text-[#00ff41]/50 uppercase tracking-widest mb-1">DEFENSIVE POSTURE</div>
                   <div className="bg-[#00ff41]/10 border border-[#00ff41]/20 rounded px-2 py-1 text-xs flex justify-between">
                     <span className="truncate mr-2" title={cap.defensive.cert_name}>{cap.defensive.cert_name}</span>
                     <span className="font-bold text-white">{cap.defensive.protection_level}</span>
                   </div>
                </div>
              </div>

              {/* Middle Column: Active Threats (APT Groups) & Capabilities */}
              <div className="md:w-2/4 flex flex-col gap-4">
                 <div>
                   <h4 className="text-xs font-bold text-white tracking-widest border-b border-[#00ff41]/20 pb-1 mb-3">KNOWN THREAT ACTORS (APTs)</h4>
                   <div className="flex flex-wrap gap-2">
                     {cap.offensive.apt_groups?.map((apt, idx) => (
                       <div key={idx} className="bg-[#0a0a0a] border border-[#00ff41]/30 rounded px-2 py-1 relative group cursor-help">
                         <span className="text-xs font-bold text-white">{apt.name}</span>
                         {/* Hover Tooltip for APT */}
                         <div className="absolute z-20 left-0 bottom-full mb-1 hidden group-hover:block w-48 bg-black border border-[#00ff41] p-2 rounded shadow-[0_0_10px_rgba(0,255,65,0.2)]">
                           <p className="text-[10px] text-gray-400 mb-1">Aliases: {apt.aliases.join(', ') || 'None'}</p>
                           <p className="text-[10px] text-gray-400">Targets: {apt.targets.join(', ')}</p>
                         </div>
                       </div>
                     ))}
                     {(!cap.offensive.apt_groups || cap.offensive.apt_groups.length === 0) && (
                       <span className="text-xs text-gray-600">NO PUBLIC DATA</span>
                     )}
                   </div>
                 </div>

                 <div>
                   <h4 className="text-xs font-bold text-white tracking-widest border-b border-[#00ff41]/20 pb-1 mb-3">OFFENSIVE CAPABILITY VECTORS</h4>
                   <div className="flex flex-wrap gap-2 text-xs">
                     {cap.offensive.capability_areas?.map((area, idx) => (
                        <span key={idx} className="text-gray-400 bg-white/5 px-2 py-0.5 rounded">{area}</span>
                     ))}
                   </div>
                 </div>
              </div>

              {/* Right Column: Incident Log */}
              <div className="md:w-1/4">
                 <h4 className="text-xs font-bold text-[#ff0040] tracking-widest border-b border-[#ff0040]/30 pb-1 mb-3">SIGNIFICANT OPERATIONS LOG</h4>
                 <div className="space-y-3 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                   {cap.notable_incidents?.map((inc, idx) => (
                     <div key={idx} className="border-l-2 border-[#ff0040]/50 pl-2">
                       <div className="flex justify-between items-baseline mb-0.5">
                         <span className="text-xs font-bold text-white truncate mr-2">{inc.name}</span>
                         <span className="text-[10px] bg-[#ff0040]/10 text-[#ff0040] px-1 rounded">{inc.year}</span>
                       </div>
                       <p className="text-[10px] text-gray-500 leading-tight">{inc.description}</p>
                     </div>
                   ))}
                   {(!cap.notable_incidents || cap.notable_incidents.length === 0) && (
                     <span className="text-xs text-gray-600">CLEAN LOG</span>
                   )}
                 </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
