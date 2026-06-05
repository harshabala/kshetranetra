'use client';

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CountryFlag } from '@/components/CountryFlag';
import { useApiData } from '@/hooks/useApiData';

/* eslint-disable @typescript-eslint/no-var-requires */
const supplyChainsData = require('@/data/seed/supply_chains.json') as any[];
const doctrineLandData = require('@/data/seed/doctrine_land_warfare.json') as any[];
const doctrineNavalData = require('@/data/seed/doctrine_naval_warfare.json') as any[];
const doctrineAirData = require('@/data/seed/doctrine_air_warfare.json') as any[];
const nuclearData = require('@/data/seed/nuclear_forces.json') as any[];
const cyberData = require('@/data/seed/cyber_capabilities.json') as any[];
const flashpointsData = require('@/data/seed/flashpoint_briefings.json') as any[];
const intelData = require('@/data/seed/intelligence_agencies.json') as any[];

const FALLBACK_COUNTRIES_MAP: Record<string, string> = {
  IND: 'India', CHN: 'China', USA: 'United States', RUS: 'Russia',
  PAK: 'Pakistan', ISR: 'Israel', GBR: 'United Kingdom', FRA: 'France',
  PRK: 'North Korea', IRN: 'Iran'
};

// Extremely simplified mock since the real data is in a python dictionary
const FALLBACK_ARSENAL: Record<string, any> = {
  USA: {
    Land: ['M1A2 Abrams', 'M2 Bradley', 'HIMARS', 'AH-64 Apache', 'Patriot PAC-3'],
    Naval: ['Nimitz-class Carrier', 'Virginia-class SSN', 'Arleigh Burke-class DDG', 'Ohio-class SSBN', 'Los Angeles-class SSN'],
    Air: ['F-35A Lightning II', 'F-22 Raptor', 'B-2 Spirit', 'B-52H Stratofortress', 'F-15EX Eagle II']
  },
  CHN: {
    Land: ['Type 99A MBT', 'Type 15 Light Tank', 'ZBD-04A IFV', 'PHL-16 MLRS', 'HQ-9B SAM'],
    Naval: ['Type 003 Fujian Carrier', 'Type 055 Destroyer', 'Type 052D Destroyer', 'Type 094 SSBN', 'Type 039A Submarine'],
    Air: ['J-20 Mighty Dragon', 'J-16 Strike Fighter', 'J-10C', 'Y-20 Transport', 'H-6N Bomber']
  },
  RUS: {
    Land: ['T-90M', 'T-72B3', 'BMP-3', 'Iskander-M', 'S-400 Triumf'],
    Naval: ['Borei-class SSBN', 'Yasen-class SSGN', 'Admiral Gorshkov Frigate', 'Kilo-class Submarine', 'Kirov-class Cruiser'],
    Air: ['Su-57', 'Su-35S', 'Su-34', 'Tu-160', 'Ka-52 Alligator']
  },
  IND: {
    Land: ['T-90S Bhishma', 'Arjun Mk.1A', 'BMP-2 Sarath', 'Pinaka MLRS', 'BrahMos Missile'],
    Naval: ['INS Vikrant', 'INS Vikramaditya', 'Kolkata-class DDG', 'Kalvari-class SSK', 'Arihant-class SSBN'],
    Air: ['Su-30MKI', 'Rafale', 'Tejas Mk.1', 'C-17 Globemaster', 'AH-64E Apache']
  }
};

const SectionCard = ({ title, children, defaultOpen = false }: { title: string, children: React.ReactNode, defaultOpen?: boolean }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border border-cyan-900/40 rounded-lg overflow-hidden bg-zinc-900/30 backdrop-blur-sm mb-6">
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="w-full flex items-center justify-between p-4 bg-zinc-900/80 hover:bg-zinc-800 transition-colors border-b border-cyan-900/30 font-semibold tracking-wider text-cyan-50"
      >
        <span className="uppercase text-sm tracking-widest text-cyan-400">{title}</span>
        <span className="text-cyan-600 font-mono">{isOpen ? '[-]' : '[+]'}</span>
      </button>
      {isOpen && <div className="p-4 sm:p-6 text-zinc-300 text-sm">{children}</div>}
    </div>
  );
};

export default function CountryProfile() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();

  const FALLBACK_DATA = {
    code,
    name: FALLBACK_COUNTRIES_MAP[code] || code,
    arsenal: FALLBACK_ARSENAL[code] || { Land: ['Classified / Unknown'], Naval: ['Classified / Unknown'], Air: ['Classified / Unknown'] },
  };

  const { data: countryData, loading, error, apiError, isDemoData } = useApiData(`/api/countries/${code}`, FALLBACK_DATA);

  const fullName = countryData?.name || FALLBACK_COUNTRIES_MAP[code] || code;

  // Extract from JSON
  const supply = (supplyChainsData as any[]).find(c => c.country_code === code);
  const docLand = (doctrineLandData as Record<string, any>)[code];
  const docNaval = (doctrineNavalData as Record<string, any>)[code];
  const docAir = (doctrineAirData as Record<string, any>)[code];
  const nuke = (nuclearData as any[]).find(c => c.country_code === code);
  const cyber = (cyberData as any[]).find(c => c.country_code === code);
  
  // Flashpoints involve the country if their parties_involved array includes the code
  const flashpoints = (flashpointsData as any[]).filter(f => f.parties_involved?.includes(code));
  const intels = (intelData as any[]).filter(i => i.country_code === code);

  const arsenal = countryData?.arsenal || FALLBACK_ARSENAL[code] || { Land: ['Classified / Unknown'], Naval: ['Classified / Unknown'], Air: ['Classified / Unknown'] };

  const [activeDocTab, setActiveDocTab] = useState<'land' | 'naval' | 'air'>('land');

  return (
    <div className="min-h-screen bg-zinc-950 text-cyan-50 p-4 md:p-8 font-sans selection:bg-cyan-900 selection:text-cyan-50">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex items-center gap-4">
          <Link href="/country" className="text-cyan-600 hover:text-cyan-400 font-mono transition-colors text-sm">
            &larr; BACK TO INDEX
          </Link>
        </div>

        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between border-b border-cyan-900/50 pb-6 gap-6">
          <div className="flex items-center gap-6">
            <CountryFlag code={code} size="lg" />
            <div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold uppercase tracking-tighter text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.4)]">
                {fullName}
              </h1>
              <p className="mt-2 text-zinc-400 tracking-widest text-sm">— STRATEGIC PROFILE —</p>
            </div>
          </div>
          {supply && (
            <div className="flex gap-6 font-mono text-sm bg-zinc-900/50 p-4 rounded-lg border border-cyan-900/20">
              <div className="flex flex-col">
                <span className="text-zinc-500 text-xs">DEFENSE BUDGET</span>
                <span className="text-cyan-300">${supply.defense_budget_usd_billions}B ({supply.defense_budget_pct_gdp}%)</span>
              </div>
              <div className="flex flex-col">
                <span className="text-zinc-500 text-xs">INDIGENOUS PROD.</span>
                <span className="text-cyan-300">{supply.indigenous_production_capability}%</span>
              </div>
            </div>
          )}
        </header>

        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

        {/* 1. Overview / Status Card was handled in Header (Budget, GDP, Ind. Prod) */}

        {/* 2. Military Doctrine */}
        {(docLand || docNaval || docAir) && (
          <SectionCard title="Military Doctrine" defaultOpen={true}>
            <div className="flex gap-4 border-b border-zinc-800 mb-4 pb-2">
              <button onClick={() => setActiveDocTab('land')} className={`uppercase font-mono text-xs tracking-wider pb-2 border-b-2 ${activeDocTab === 'land' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-zinc-500 hover:text-cyan-200'} transition-all`}>Land Warfare</button>
              <button onClick={() => setActiveDocTab('naval')} className={`uppercase font-mono text-xs tracking-wider pb-2 border-b-2 ${activeDocTab === 'naval' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-zinc-500 hover:text-cyan-200'} transition-all`}>Naval Warfare</button>
              <button onClick={() => setActiveDocTab('air')} className={`uppercase font-mono text-xs tracking-wider pb-2 border-b-2 ${activeDocTab === 'air' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-zinc-500 hover:text-cyan-200'} transition-all`}>Air Warfare</button>
            </div>
            
            <div className="min-h-[100px]">
              {activeDocTab === 'land' && docLand && (
                <div className="space-y-4">
                  <p><strong className="text-cyan-400">Core Philosophy:</strong> {docLand.core_philosophy}</p>
                  <p><strong className="text-cyan-400">Force Structure:</strong> {docLand.force_structure}</p>
                  <div>
                    <strong className="text-cyan-400 mb-2 block">Key Concepts:</strong>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-400 text-sm">
                      {docLand.key_concepts?.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              {activeDocTab === 'naval' && docNaval && (
                <div className="space-y-4">
                  <p><strong className="text-cyan-400">Core Philosophy:</strong> {docNaval.core_philosophy}</p>
                  <div>
                    <strong className="text-cyan-400 mb-2 block">Strategic Priorities:</strong>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-400 text-sm">
                      {docNaval.strategic_priorities?.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              {activeDocTab === 'air' && docAir && (
                <div className="space-y-4">
                  <p><strong className="text-cyan-400">Core Philosophy:</strong> {docAir.core_philosophy}</p>
                  <div>
                    <strong className="text-cyan-400 mb-2 block">Strategic Priorities:</strong>
                    <ul className="list-disc pl-5 space-y-1 text-zinc-400 text-sm">
                      {docAir.strategic_priorities?.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        )}

        {/* 3. Nuclear Status */}
        {nuke && (
          <SectionCard title="Nuclear Status">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">WARHEADS</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-zinc-800 pb-1">
                    <span className="text-zinc-400">Total Estimated</span>
                    <span className="font-mono text-rose-400 font-bold">{nuke.estimated_warheads_total}</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-800 pb-1">
                    <span className="text-zinc-400">Deployed</span>
                    <span className="font-mono text-amber-400">{nuke.estimated_deployed}</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-800 pb-1">
                    <span className="text-zinc-400">Reserve</span>
                    <span className="font-mono">{nuke.estimated_reserve}</span>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-zinc-900 border border-zinc-800 rounded">
                  <span className="text-zinc-500 text-xs block mb-1">NFU POLICY</span>
                  <span className={`text-sm ${nuke.no_first_use_policy ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {nuke.no_first_use_policy ? 'Strict No First Use' : 'No strict NFU policy / Ambiguous'}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">DOCTRINE</h3>
                <p className="text-sm text-zinc-400 leading-relaxed mb-4">{nuke.nuclear_doctrine}</p>
                <div className="text-sm">
                  <strong className="text-zinc-300">Second Strike capability:</strong> {nuke.second_strike_capability}
                </div>
              </div>
            </div>
            {nuke.delivery_systems && (
               <div className="mt-6">
                  <h3 className="text-cyan-400 font-mono text-xs mb-3">DELIVERY SYSTEMS</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="bg-zinc-900 p-3 rounded">
                       <span className="block text-xs text-zinc-500 mb-2">ICBMs</span>
                       <ul className="list-disc pl-4 text-xs text-zinc-300">{nuke.delivery_systems.icbm?.map((i:any, idx:number) => <li key={idx}>{i.name}</li>)}</ul>
                     </div>
                     <div className="bg-zinc-900 p-3 rounded">
                       <span className="block text-xs text-zinc-500 mb-2">SLBMs</span>
                       <ul className="list-disc pl-4 text-xs text-zinc-300">{nuke.delivery_systems.slbm?.map((i:any, idx:number) => <li key={idx}>{i.name}</li>)}</ul>
                     </div>
                     <div className="bg-zinc-900 p-3 rounded">
                       <span className="block text-xs text-zinc-500 mb-2">BOMBERS</span>
                       <ul className="list-disc pl-4 text-xs text-zinc-300">{nuke.delivery_systems.strategic_bombers?.map((i:any, idx:number) => <li key={idx}>{i.name}</li>)}</ul>
                     </div>
                  </div>
               </div>
            )}
          </SectionCard>
        )}

        {/* 4. Arsenal Summary */}
        <SectionCard title="Arsenal Summary">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-cyan-400 font-mono text-xs mb-3 border-b border-cyan-900/50 pb-2">LAND FORCES</h3>
              <ul className="space-y-2 mt-2">
                {arsenal.Land.map((w: string, i: number) => (
                  <li key={i} className="text-sm text-zinc-300 flex items-center before:content-['▸'] before:mr-2 before:text-cyan-600">{w}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-cyan-400 font-mono text-xs mb-3 border-b border-cyan-900/50 pb-2">NAVAL FORCES</h3>
              <ul className="space-y-2 mt-2">
                {arsenal.Naval.map((w: string, i: number) => (
                  <li key={i} className="text-sm text-zinc-300 flex items-center before:content-['▸'] before:mr-2 before:text-cyan-600">{w}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-cyan-400 font-mono text-xs mb-3 border-b border-cyan-900/50 pb-2">AIR FORCES</h3>
              <ul className="space-y-2 mt-2">
                {arsenal.Air.map((w: string, i: number) => (
                  <li key={i} className="text-sm text-zinc-300 flex items-center before:content-['▸'] before:mr-2 before:text-cyan-600">{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </SectionCard>

        {/* 5. Supply Chain */}
        {supply && (
          <SectionCard title="Supply Chain & Logistics">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">KEY SUPPLIERS</h3>
                <div className="space-y-4">
                  {supply.key_suppliers?.map((s: any, idx: number) => (
                    <div key={idx} className="bg-zinc-900/80 p-3 rounded border border-zinc-800 flex justify-between">
                      <div>
                        <span className="font-bold text-zinc-200 block mb-1">{s.country}</span>
                        <div className="flex flex-wrap gap-1">
                          {s.items?.map((item: string, i: number) => (
                            <span key={i} className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">{item}</span>
                          ))}
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded max-h-6 flex items-center ${s.dependency_level === 'critical' ? 'bg-rose-900/50 text-rose-300' : s.dependency_level === 'significant' ? 'bg-amber-900/50 text-amber-300' : 'bg-zinc-800 text-zinc-300'}`}>
                        {s.dependency_level}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">VULNERABILITIES</h3>
                <ul className="space-y-2 pl-4 list-disc text-sm text-rose-300/80">
                  {supply.vulnerabilities?.map((v: string, i: number) => <li key={i}>{v}</li>)}
                </ul>
              </div>
            </div>
          </SectionCard>
        )}

        {/* 6. Cyber Capability */}
        {cyber && (
          <SectionCard title="Cyber Capability">
            <div className="mb-6 flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <span className="text-zinc-500 font-mono text-xs block mb-1">COMMAND</span>
                <span className="text-lg text-cyan-300">{cyber.cyber_command_name}</span>
              </div>
              <div className="text-right">
                <span className="text-zinc-500 font-mono text-xs block mb-1">TIER</span>
                <span className="text-2xl font-bold bg-cyan-900/30 text-cyan-400 px-3 py-1 rounded border border-cyan-700/50">{cyber.tier}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">APT GROUPS</h3>
                <div className="space-y-3">
                  {cyber.offensive_capabilities?.apt_groups?.map((g: any, i: number) => (
                    <div key={i} className="p-3 bg-zinc-900 rounded border border-zinc-800 text-sm">
                      <strong className="text-zinc-200 block">{g.name}</strong>
                      <span className="text-zinc-500 text-xs block mb-2 font-mono">Aliases: {g.known_aliases}</span>
                      <p className="text-zinc-400 leading-relaxed">{g.notable_operations}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-cyan-400 font-mono text-xs mb-3">NOTABLE INCIDENTS</h3>
                <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
                  {cyber.notable_incidents?.map((inc: any, i: number) => (
                    <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-5 h-5 rounded-full border-2 border-zinc-950 bg-cyan-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10" />
                      <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-3 bg-zinc-900/60 rounded border border-zinc-800/80 shadow">
                        <div className="flex justify-between mb-1">
                          <span className="font-bold text-zinc-300 text-sm">{inc.name}</span>
                          <span className="text-xs font-mono text-cyan-500">{inc.year}</span>
                        </div>
                        <p className="text-xs text-zinc-400">{inc.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>
        )}

        {/* 7. Active Flashpoints */}
        {flashpoints.length > 0 && (
          <SectionCard title={`Active Flashpoints (${flashpoints.length})`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {flashpoints.map((fp: any, idx: number) => (
                <div key={idx} className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-lg relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${fp.severity > 8 ? 'bg-rose-500' : fp.severity > 6 ? 'bg-amber-500' : 'bg-cyan-500'}`} />
                  <div className="pl-3">
                    <div className="flex justify-between items-start mb-2">
                       <h4 className="font-bold text-zinc-200">{fp.name}</h4>
                       <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded font-mono ${fp.status === 'active' ? 'bg-rose-900/30 text-rose-400 border border-rose-900/50' : fp.status === 'escalating' ? 'bg-amber-900/30 text-amber-400 border border-amber-900/50' : 'bg-zinc-800 text-zinc-400 border border-zinc-700'}`}>
                         {fp.status}
                       </span>
                    </div>
                    <p className="text-xs text-zinc-400 mb-3 line-clamp-2">{fp.background}</p>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      SEVERITY: {fp.severity}/10 
                      <span className="mx-2">|</span> 
                      PARTIES: {fp.parties_involved.join(', ')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        {/* 8. Intelligence Agencies */}
        {intels.length > 0 && (
          <SectionCard title="Intelligence Agencies">
             <div className="space-y-4">
                {intels.map((intel: any, i: number) => (
                   <div key={i} className="bg-zinc-900/40 p-4 rounded border border-cyan-900/20">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                         <div>
                            <h3 className="text-lg font-bold text-emerald-400/90 drop-shadow">{intel.agency_name}</h3>
                            <span className="text-xs text-zinc-400 font-mono">{intel.type}</span>
                         </div>
                         <div className="text-right">
                           {intel.estimated_budget_usd && (
                              <span className="text-xs bg-zinc-800/50 text-zinc-300 px-2 py-1 rounded border border-zinc-700">
                                Est. Budget: {typeof intel.estimated_budget_usd === 'number' ? `$${(intel.estimated_budget_usd / 1e9).toFixed(1)}B` : intel.estimated_budget_usd}
                              </span>
                           )}
                         </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                         <div>
                           <strong className="text-cyan-500/80 uppercase mb-1 block">Focus Areas</strong>
                           <ul className="list-disc pl-4 text-zinc-300 space-y-1">
                              {intel.focus_areas?.map((item: string, idx: number) => <li key={idx}>{item}</li>)}
                           </ul>
                         </div>
                         <div>
                           <strong className="text-cyan-500/80 uppercase mb-1 block">Known Capabilities</strong>
                           <ul className="list-disc pl-4 text-zinc-300 space-y-1">
                              {intel.known_capabilities?.map((item: string, idx: number) => <li key={idx}>{item}</li>)}
                           </ul>
                         </div>
                      </div>
                   </div>
                ))}
             </div>
          </SectionCard>
        )}

      </div>
    </div>
  );
}
