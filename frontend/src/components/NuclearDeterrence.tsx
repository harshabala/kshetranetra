'use client';

import React from 'react';

// Common interfaces mapping to the JSON structure
export interface DeliverySystem {
  name: string;
  range_km?: number;
  quantity?: number | string;
}

export interface NuclearForce {
  country_code: string;
  country_name?: string;
  estimated_warheads_total: number;
  estimated_deployed?: number;
  delivery_systems?: {
    icbm?: DeliverySystem[];
    slbm?: DeliverySystem[];
    strategic_bombers?: DeliverySystem[];
  };
  nuclear_doctrine?: string;
  no_first_use_policy: boolean;
}

export interface NuclearDeterrenceProps {
  forces: NuclearForce[];
}

// Simple internal SVG icons
const IcbmIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 14v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/>
    <path d="M9 14V6a3 3 0 0 1 6 0v8"/>
    <path d="M12 2v2"/>
  </svg>
);

const SlbmIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12h-4l-3-9L9 12H2"/>
    <path d="M2 16h20M2 20h20"/>
  </svg>
);

const BomberIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.7L3 8.5 8 13l-4 4-2.5-.5L1 18l3.5 1.5L6 23l1.5-.5.5-2.5 4-4 4.5 5c.5.2.8-.2.7-.7l-1.8-8.2z"/>
  </svg>
);

export default function NuclearDeterrence({ forces }: NuclearDeterrenceProps) {
  // Sort descending by warhead count for a logical chart
  const sortedForces = [...forces].sort((a, b) => b.estimated_warheads_total - a.estimated_warheads_total);
  
  // Find max for the bar chart scaling
  const maxWarheads = Math.max(...sortedForces.map(f => f.estimated_warheads_total), 1);

  return (
    <div className="bg-canvas p-6 text-body font-mono w-full max-w-5xl mx-auto border border-hairline rounded-md">
      <h2 className="text-2xl font-normal mb-6 text-hostile tracking-caption-mono-sm border-b border-hairline pb-2 flex items-center gap-3">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v6M12 16v6M22 12h-6M8 12H2M19.07 4.93l-4.24 4.24M9.17 14.83l-4.24 4.24M19.07 19.07l-4.24-4.24M9.17 9.17L4.93 4.93"/>
        </svg>
        STRATEGIC DETERRENCE STATUS
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sortedForces.map((force) => {
          const hasIcbm = force.delivery_systems?.icbm && force.delivery_systems.icbm.length > 0;
          const hasSlbm = force.delivery_systems?.slbm && force.delivery_systems.slbm.length > 0;
          const hasBombers = force.delivery_systems?.strategic_bombers && force.delivery_systems.strategic_bombers.length > 0;
          
          return (
            <div key={force.country_code} className="bg-canvas-soft/60 border border-hairline rounded p-4 flex flex-col gap-3">
              <div className="flex justify-between items-center border-b border-hairline pb-2">
                <span className="text-lg font-normal text-ink tracking-caption-mono-sm">{force.country_name || force.country_code}</span>
                <span className={`text-xs px-2 py-1 font-normal rounded uppercase border ${ force.no_first_use_policy ? 'border-hairline text-accent-breeze' : 'border-hostile text-hostile' }`}>
                  {force.no_first_use_policy ? 'NFU: YES' : 'NFU: NO'}
                </span>
              </div>

              {/* Bar Chart Section */}
              <div>
                <div className="flex justify-between text-xs text-body mb-1">
                  <span>EST. TOTAL WARHEADS</span>
                  <span className="text-accent-breeze font-normal">{force.estimated_warheads_total.toLocaleString()}</span>
                </div>
                <div className="w-full h-3 bg-canvas-soft rounded overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-hostile to-accent-sunset"
                    style={{ width: `${(force.estimated_warheads_total / maxWarheads) * 100}%` }}
                  />
                </div>
                {force.estimated_deployed !== undefined && (
                  <div className="text-[11px] text-body-mid mt-1 uppercase">
                    Deployed: {force.estimated_deployed.toLocaleString()}
                  </div>
                )}
              </div>

              {/* Triad Delivery Systems */}
              <div className="flex gap-2 text-xs">
                <div className={`flex items-center gap-1 px-2 py-1 rounded border ${hasIcbm ? 'border-hairline text-accent-sunset' : 'border-hairline text-body-mid'}`}>
                  <IcbmIcon /> ICBM
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded border ${hasSlbm ? 'border-hairline text-accent-breeze' : 'border-hairline text-body-mid'}`}>
                  <SlbmIcon /> SLBM
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded border ${hasBombers ? 'border-hairline0 text-ink/80' : 'border-hairline text-body-mid'}`}>
                  <BomberIcon /> BOMBER
                </div>
              </div>

              {/* Doctrine Snippet */}
              {force.nuclear_doctrine && (
                <div className="mt-2 text-xs text-body leading-relaxed border-t border-hairline pt-2">
                  <span className="text-body-mid block mb-1">DOCTRINE:</span>
                  <p className="line-clamp-3">{force.nuclear_doctrine}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
