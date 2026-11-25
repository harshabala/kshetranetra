'use client';

import React, { useState } from 'react';

export interface Supplier {
  country: string;
  items: string;
  dependency_level: 'critical' | 'high' | 'moderate' | 'low';
}

export interface StrategicReserves {
  fuel?: number; // days
  ammo?: number; // days
  food?: number; // days
}

export interface SupplyChainData {
  country_code: string;
  defense_budget_usd_billions?: number;
  indigenous_production_capability: number; // 0-100
  key_suppliers: Supplier[];
  strategic_reserves_days?: StrategicReserves;
  vulnerabilities: string[];
}

export interface SupplyChainPanelProps {
  data: SupplyChainData[];
}

export default function SupplyChainPanel({ data }: SupplyChainPanelProps) {
  const [selectedCountry, setSelectedCountry] = useState<string>(data[0]?.country_code || '');

  if (!data || data.length === 0) return <div className="p-4 text-hostile font-mono">NO LOGISTICS DATA</div>;

  const currentData = data.find(d => d.country_code === selectedCountry) || data[0];

  // Colors for dependency levels
  const getDependencyColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'critical': return 'text-hostile border-hostile bg-hostile/10';
      case 'high': return 'text-accent-sunset border-hairline bg-canvas-soft';
      case 'moderate': return 'text-accent-breeze border-hairline bg-accent-breeze/10';
      case 'low': return 'text-accent-breeze border-hairline bg-accent-breeze/10';
      default: return 'text-body border-hairline';
    }
  };

  // Simple Donut Chart SVG
  const renderDonut = (percentage: number) => {
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    
    return (
      <div className="relative w-32 h-32 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="64" cy="64" r="40" fill="transparent" stroke="#1f2937" strokeWidth="8" />
          <circle 
            cx="64" cy="64" r="40" fill="transparent" 
            stroke="#00ff41" strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-normal text-ink">{percentage}%</span>
          <span className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm">INDIGENOUS</span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-canvas border border-hairline rounded-md p-6 font-mono text-body max-w-5xl mx-auto w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b border-hairline pb-4 gap-4">
        <h2 className="text-2xl font-normal text-accent-breeze tracking-caption-mono-sm flex items-center gap-3">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="9" y1="21" x2="9" y2="9"/>
          </svg>
          LOGISTICS & SECURE CHAINS
        </h2>
        
        {/* Country Selector */}
        <select 
          aria-label="Select country for supply chain operations"
          value={selectedCountry}
          onChange={(e) => setSelectedCountry(e.target.value)}
          className="bg-canvas-soft/50 border border-hairline/50 text-accent-breeze px-4 py-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-hairline uppercase tracking-caption-mono-sm appearance-none cursor-pointer"
          style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2300e5ff%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .7rem top 50%', backgroundSize: '.65rem auto', paddingRight: '2rem' }}
        >
          {data.map(d => <option key={d.country_code} value={d.country_code}>{d.country_code} OPERATIONS</option>)}
        </select>
      </div>

      <div key={currentData.country_code} className="animate-in fade-in slide-in-from-top-4 duration-500 grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Col: Overview & Dashboard */}
        <div className="flex flex-col gap-6 col-span-1">
          <div className="bg-canvas-soft/40 border border-hairline p-5 rounded-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-body-mid uppercase tracking-caption-mono-sm mb-1">DEFENSE BUDGET</p>
              <p className="text-2xl font-normal text-ink">${currentData.defense_budget_usd_billions || '??'}B</p>
            </div>
            <svg className="w-8 h-8 text-accent-sunset opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          
          <div className="bg-canvas-soft/40 border border-hairline p-5 rounded-sm flex flex-col items-center">
            <p className="text-xs text-body-mid uppercase tracking-caption-mono-sm mb-4 self-start">MANUFACTURING INDEPENDENCE</p>
            {renderDonut(currentData.indigenous_production_capability)}
          </div>
        </div>

        {/* Middle Col: Reserves Bar Charts */}
        <div className="col-span-1 md:col-span-2 bg-canvas-soft/40 border border-hairline p-5 rounded-sm flex flex-col">
          <p className="text-xs text-body-mid uppercase tracking-caption-mono-sm mb-4 flex justify-between items-center">
             <span>STRATEGIC RESERVES (DAYS OF SUPPLY)</span>
             <svg className="w-4 h-4 text-accent-breeze" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </p>
          
          <div className="space-y-5 mt-2">
            {[ 
              { label: 'FUEL / POL', val: currentData.strategic_reserves_days?.fuel, color: 'bg-accent-sunset' },
              { label: 'AMMUNITION', val: currentData.strategic_reserves_days?.ammo, color: 'bg-hostile' },
              { label: 'RATIONS / MED', val: currentData.strategic_reserves_days?.food, color: 'bg-accent-breeze' }
            ].map((res) => (
              <div key={res.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-ink font-normal tracking-wider">{res.label}</span>
                  <span>{res.val !== undefined ? `${res.val} DAYS` : 'CLASSIFIED'}</span>
                </div>
                <div className="w-full h-3 bg-canvas-soft rounded overflow-hidden">
                  {res.val !== undefined ? (
                    <div 
                      className={`h-full ${res.color}`} 
                      style={{ width: `${Math.min((res.val / 180) * 100, 100)}%` }} // Assumes 180 is max for chart scale
                    />
                  ) : (
                    <div className="h-full w-full stripe-pattern bg-canvas-mid opacity-50" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Left: Foreign Suppliers */}
        <div className="col-span-1 md:col-span-2 bg-canvas-soft/40 border border-hairline p-5 rounded-sm">
           <p className="text-xs text-body-mid uppercase tracking-caption-mono-sm mb-4">CRITICAL FOREIGN DEPENDENCIES</p>
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
             {currentData.key_suppliers?.map((supplier, idx) => (
               <div key={idx} className={`p-3 rounded border text-sm ${getDependencyColor(supplier.dependency_level)}`}>
                 <div className="flex justify-between items-center mb-1">
                   <strong className="tracking-wider">{supplier.country}</strong>
                   <span className="text-[11px] uppercase border-b border-current opacity-70 pb-0.5">{supplier.dependency_level} RISK</span>
                 </div>
                 <p className="text-xs opacity-80 mt-2 truncate text-ink">{supplier.items}</p>
               </div>
             ))}
             {(!currentData.key_suppliers || currentData.key_suppliers.length === 0) && (
               <div className="text-sm text-body-mid col-span-2">No massive foreign dependencies declared.</div>
             )}
           </div>
        </div>

        {/* Bottom Right: Vulnerabilities */}
        <div className="col-span-1 bg-hostile/5 border border-hostile/20 p-5 rounded-sm">
          <p className="text-xs text-hostile font-normal uppercase tracking-caption-mono-sm mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            SYSTEMIC VULNERABILITIES
          </p>
          <ul className="space-y-3 text-sm">
            {currentData.vulnerabilities?.map((vuln, idx) => (
              <li key={idx} className="flex gap-2 items-start text-body">
                <span className="text-hostile opacity-80 mt-1">::</span>
                <span className="leading-snug">{vuln}</span>
              </li>
            ))}
          </ul>
        </div>
        
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .stripe-pattern {
          background-image: repeating-linear-gradient(
            45deg,
            transparent,
            transparent 5px,
            rgba(255,255,255,0.1) 5px,
            rgba(255,255,255,0.1) 10px
          );
        }
      `}} />
    </div>
  );
}
