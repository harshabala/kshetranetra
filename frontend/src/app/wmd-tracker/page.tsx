'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface WMDProgram { country: string; nuclear_status: string; chemical_status: string; biological_status: string; treaty_compliance: string[]; threat_level: 'critical' | 'high' | 'medium' | 'low'; description: string; }

const THREAT_COLORS: Record<string, string> = { critical: HUD.red, high: '#ff7a17', medium: HUD.amber, low: HUD.green };
const FLAG: Record<string, string> = { IRN: '🇮🇷', PRK: '🇰🇵', SYR: '🇸🇾', MYR: '🇲🇲', PAK: '🇵🇰', LBY: '🇱🇾', EGY: '🇪🇬', ISR: '🇮🇱' };

const FALLBACK_PROGRAMS: WMDProgram[] = [
  { country: 'IRN', nuclear_status: 'Enriching to 60% (90% weapons-grade threshold). Breakout time: ~2 weeks. Fordow underground facility.', chemical_status: 'Declared stocks destroyed. CWC member. Residual capability suspected.', biological_status: 'BWC signatory. Defensive research. No confirmed offensive program.', treaty_compliance: ['NPT member (non-compliance)', 'CWC member', 'BWC signatory', 'JCPOA withdrawn (US 2018)'], threat_level: 'critical', description: 'Most pressing nuclear proliferation concern. IAEA access restricted. Israel-Iran escalation could trigger breakout decision.' },
  { country: 'PRK', nuclear_status: '50+ warheads estimated. Tested 6 times (2006-2017). HEU and Pu routes. ICBM capable (Hwasong-17/18).', chemical_status: '2,500-5,000 tons estimated. Largest CW stockpile outside P5. VX agent confirmed (Kim Jong-nam assassination).', biological_status: 'Suspected biological weapons program. 13+ pathogen types. Limited BWC compliance.', treaty_compliance: ['Withdrew NPT 2003', 'Not CWC member', 'BWC acceded', 'No IAEA inspections since 2009'], threat_level: 'critical', description: 'Only country to test nuclear weapons in 21st century. Proliferation risk to state and non-state actors.' },
  { country: 'SYR', nuclear_status: 'Covert reactor destroyed by Israeli airstrike (2007). No current program known.', chemical_status: 'Declared CW program "destroyed" under OPCW. Confirmed sarin use (Ghouta 2013). Chlorine barrel bombs 2014-2018.', biological_status: 'Suspected defensive research. BWC signatory. Post-civil war status unknown.', treaty_compliance: ['NPT member', 'CWC member (violations)', 'BWC signatory', 'OPCW sanctions'], threat_level: 'high', description: 'Confirmed chemical weapons use against civilians. OPCW Investigation and Identification Team attributed attacks to Assad regime.' },
  { country: 'PAK', nuclear_status: '170 warheads. Fastest growing arsenal. Tactical nuclear weapons (Nasr/Hatf-IX). Delivery: Shaheen-III (2750km).', chemical_status: 'CWC member. No confirmed program.', biological_status: 'BWC member. Defensive research only.', treaty_compliance: ['Non-NPT', 'CWC member', 'BWC member', 'A.Q. Khan network (dismantled)'], threat_level: 'high', description: 'A.Q. Khan network proliferated centrifuge technology to Libya, Iran, North Korea. Fastest growing nuclear arsenal. Tactical nuke doctrine.' },
  { country: 'ISR', nuclear_status: 'Estimated 90 warheads. Nuclear ambiguity policy. Jericho III ICBM. Dolphin submarine SLCM.', chemical_status: 'Signed CWC but not ratified. Nes Ziona research facility. Defensive capability.', biological_status: 'Not BWC signatory. Nes Ziona biological defense institute.', treaty_compliance: ['Non-NPT', 'CWC signed (not ratified)', 'Not BWC signatory', 'No IAEA full-scope safeguards'], threat_level: 'medium', description: 'Undeclared nuclear state. Nuclear ambiguity policy ("neither confirm nor deny"). Suspected of 1979 Vela Incident test.' },
  { country: 'MYR', nuclear_status: 'No nuclear program. Russia-built research reactor (decommissioned).', chemical_status: 'Suspected stockpile pre-2013. CWC member. Military use against ethnic minorities alleged.', biological_status: 'BWC member. Limited biosafety infrastructure.', treaty_compliance: ['NPT member', 'CWC member', 'BWC member'], threat_level: 'medium', description: 'Military junta accused of using chemical agents against pro-democracy protesters. Limited verification capacity.' },
  { country: 'EGY', nuclear_status: 'No weapons program. Dabaa NPP under construction (Russian-built). IAEA safeguards.', chemical_status: 'Used CW in Yemen (1963-67). Not CWC signatory. Legacy stockpile status unknown.', biological_status: 'BWC member. No known offensive program.', treaty_compliance: ['NPT member', 'Not CWC signatory', 'BWC member'], threat_level: 'low', description: 'Only Middle Eastern state not to sign CWC. Historical CW use in Yemen. Links refusal to join CWC to Israeli nuclear ambiguity.' },
];

export default function WMDPage() {
  const [selectedProgram, setSelectedProgram] = useState<WMDProgram | null>(null);
  const { data: programs, loading, error, refetch } = useApiData<WMDProgram[]>('/api/nuclear', FALLBACK_PROGRAMS);
  const PROGRAMS = programs || FALLBACK_PROGRAMS;

  return (
    <PageWrapper title="WMD PROLIFERATION" subtitle="NUCLEAR, CHEMICAL & BIOLOGICAL WEAPONS TRACKER">
      {/* Flagship states */}
      {loading && <div className="text-ink animate-pulse font-mono py-4 tracking-caption-mono-sm">MONITORING PROLIFERATION NETWORKS...</div>}
      {error && (
        <div className="hud-panel p-5 border border-hostile/30 mb-6 flex items-center justify-between">
          <div className="text-sm text-hostile">PROLIFERATION FEED FAULT: {error}. Using seed.</div>
          <button onClick={refetch} className="text-xs px-3 py-1 border border-hostile/40 rounded tracking-caption-mono-sm hover:bg-hostile/10">RETRY</button>
        </div>
      )}

      {/* sdd-2: War Room integration callout */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="hud-panel p-4 border border-hairline text-sm flex items-center justify-between">
          <div>
            <span className="text-accent-sunset font-normal">Proliferation data available for simulation seeding.</span> Launch War Room with WMD context.
          </div>
          <Link href="/war-room?prompt=WMD proliferation scenario: Model escalation risk and international response if a non-state actor acquires tactical nuclear material from one of the tracked programs." className="text-xs px-4 py-2 border border-white/25 rounded-full text-accent-sunset hover:bg-canvas-soft">LAUNCH WITH WMD CONTEXT</Link>
        </div>
      </div>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { label: 'PROGRAMS TRACKED', value: PROGRAMS.length, color: HUD.red },
            { label: 'CRITICAL THREATS', value: PROGRAMS.filter((p) => p.threat_level === 'critical').length, color: HUD.amber },
          ].map((s) => (
            <div key={s.label} className="hud-panel p-6 border border-hairline text-center text-body">
               <div className="text-[11px] tracking-caption-mono-sm uppercase mb-2">{s.label}</div>
               <div className="text-3xl font-normal font-mono" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-4">
          {PROGRAMS.map((prog) => {
            const isSelected = selectedProgram?.country === prog.country;
            const color = THREAT_COLORS[prog.threat_level];
            return (
              <div key={prog.country} 
                   role="button"
                   tabIndex={0}
                   aria-expanded={isSelected}
                   aria-label={`Inspect ${prog.country} WMD program`}
                   onClick={() => setSelectedProgram(isSelected ? null : prog)} 
                   onKeyDown={(e) => {
                     if (e.key === 'Enter' || e.key === ' ') {
                       e.preventDefault();
                       setSelectedProgram(isSelected ? null : prog);
                     }
                   }}
                   className="bg-canvas-card border border-hairline rounded-sm p-5 cursor-pointer hover:border-white/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-ink font-normal text-lg">{FLAG[prog.country]} {prog.country}</span>
                  <span className="text-[11px] px-2 py-1 bg-canvas-soft/40 border rounded font-normal tracking-tighter" style={{ color, borderColor: color + '44' }}>
                    THREAT: {prog.threat_level.toUpperCase()}
                  </span>
                </div>
                <p className="text-body text-xs leading-relaxed max-w-2xl">{prog.description}</p>
                
                {isSelected && (
                  <div className="mt-8 pt-6 border-t border-hairline animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                       <div className="space-y-2">
                         <h4 className="text-[11px] text-hostile font-normal tracking-caption-mono-sm uppercase flex items-center gap-1.5">
                           <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M12 2a10 10 0 0 1 8.66 5l-4.33 2.5A5 5 0 0 0 12 7V2Z"/><path d="M20.66 17a10 10 0 0 1-17.32 0l4.33-2.5a5 5 0 0 0 8.66 0l4.33 2.5Z"/><path d="M3.34 7A10 10 0 0 1 12 2v5a5 5 0 0 0-4.33 2.5L3.34 7Z"/></svg>
                           Nuclear Posture
                         </h4>
                         <p className="text-[11px] text-body leading-relaxed font-mono">{prog.nuclear_status}</p>
                       </div>
                       <div className="space-y-2">
                         <h4 className="text-[11px] text-accent-sunset font-normal tracking-caption-mono-sm uppercase flex items-center gap-1.5">
                           <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                           Chemical Agents
                         </h4>
                         <p className="text-[11px] text-body leading-relaxed font-mono">{prog.chemical_status}</p>
                       </div>
                       <div className="space-y-2">
                         <h4 className="text-[11px] text-ink font-normal tracking-caption-mono-sm uppercase flex items-center gap-1.5">
                           <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m17 6-2.5-2.5"/><path d="m14 8-1-1"/><path d="m7 18 2.5 2.5"/><path d="m3.5 14.5.5.5"/><path d="m20 9 .5.5"/><path d="m6.5 12.5 1 1"/><path d="m16.5 10.5 1 1"/><path d="m10 16 1.5 1.5"/></svg>
                           Bio-Capability
                         </h4>
                         <p className="text-[11px] text-body leading-relaxed font-mono">{prog.biological_status}</p>
                       </div>
                    </div>
                    
                    <div className="mt-8">
                      <h4 className="text-[11px] text-body-mid font-normal tracking-caption-mono-sm uppercase mb-3">Treaty Compliance Network</h4>
                      <div className="flex flex-wrap gap-2">
                        {prog.treaty_compliance.map((t) => (
                          <span key={t} className="px-2 py-1 bg-accent-dusk/5 border border-hairline/20 text-accent-dusk text-[11px] font-normal rounded uppercase">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PageWrapper>
  );
}
