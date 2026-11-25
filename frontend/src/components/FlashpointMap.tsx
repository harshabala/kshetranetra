'use client';

import React, { useState } from 'react';

export interface Flashpoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  severity: number; // 1-10
  status: string;
  parties: string[];
  background: string;
}

export interface FlashpointMapProps {
  flashpoints: Flashpoint[];
}

export default function FlashpointMap({ flashpoints }: FlashpointMapProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getSeverityGradient = (severity: number) => {
    const percentage = (severity / 10) * 100;
    // Map severity to color gradient: Green (0-3) -> Amber (4-7) -> Red (8-10)
    return `linear-gradient(90deg, 
      ${percentage > 0 ? '#00ff41' : '#212327'} 0%, 
      ${percentage > 30 ? '#ffbf00' : '#212327'} 30%, 
      ${percentage > 70 ? '#ff0040' : '#212327'} 100%)`;
  };

  return (
    <div className="flex flex-col gap-4 bg-canvas p-6 text-body font-mono w-full max-w-4xl mx-auto border border-hairline rounded-md">
      <h2 className="text-2xl font-normal mb-4 text-accent-breeze tracking-caption-mono-sm border-b border-hairline pb-2">
        FLASHPOINT TRACKER
      </h2>
      
      <div className="flex flex-col gap-4 overflow-y-auto max-h-[800px] pr-2 custom-scrollbar">
        {flashpoints.map((fp) => (
          <div 
            key={fp.id} 
            className="flex flex-col bg-canvas-soft/40 border border-hairline p-4 rounded hover:border-hairline/50 transition-colors"
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-normal text-ink tracking-wider">{fp.name}</h3>
              <span className={`px-2 py-1 text-xs font-normal rounded bg-canvas border ${ fp.status.toLowerCase().includes('escalating') || fp.status.toLowerCase().includes('active') ? 'border-hostile text-hostile' : 'border-hairline text-accent-breeze' }`}>
                {fp.status.toUpperCase()}
              </span>
            </div>

            {/* Severity Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs mb-1">
                <span>SEVERITY INDEX</span>
                <span>{fp.severity} / 10</span>
              </div>
              <div className="w-full h-2 bg-canvas-soft rounded overflow-hidden">
                <div 
                  className="h-full" 
                  style={{ 
                    width: `${(fp.severity / 10) * 100}%`,
                    background: getSeverityGradient(fp.severity)
                  }}
                />
              </div>
            </div>

            {/* Parties Involved */}
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="text-xs text-body-mid py-1">ENTITIES:</span>
              {fp.parties.map((party) => (
                <span 
                  key={party} 
                  className="text-xs px-2 py-1 bg-white/5 text-accent-breeze border border-hairline rounded"
                >
                  {party}
                </span>
              ))}
            </div>

            {/* Background Narrative */}
            <div className="text-sm leading-relaxed border-t border-hairline pt-3">
              <p className={expandedId === fp.id ? '' : 'line-clamp-2'}>
                {fp.background}
              </p>
              <button 
                onClick={() => toggleExpand(fp.id)}
                className="text-xs text-accent-sunset hover:text-ink mt-2 transition-colors uppercase tracking-caption-mono-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze rounded-sm"
              >
                {expandedId === fp.id ? '[-] Collapse Report' : '[+] Expand Report'}
              </button>
            </div>
          </div>
        ))}
        {flashpoints.length === 0 && (
          <div className="text-center text-body-mid py-8">NO ACTIVE FLASHPOINTS DETECTED</div>
        )}
      </div>
    </div>
  );
}
