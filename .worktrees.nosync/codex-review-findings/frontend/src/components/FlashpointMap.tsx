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
      ${percentage > 0 ? '#00ff41' : '#333'} 0%, 
      ${percentage > 30 ? '#ffbf00' : '#333'} 30%, 
      ${percentage > 70 ? '#ff0040' : '#333'} 100%)`;
  };

  return (
    <div className="flex flex-col gap-4 bg-[#0a0a0a] p-6 text-gray-300 font-mono w-full max-w-4xl mx-auto border border-white/10 rounded-md">
      <h2 className="text-2xl font-bold mb-4 text-[#00e5ff] tracking-widest border-b border-white/10 pb-2">
        FLASHPOINT TRACKER
      </h2>
      
      <div className="flex flex-col gap-4 overflow-y-auto max-h-[800px] pr-2 custom-scrollbar">
        {flashpoints.map((fp) => (
          <div 
            key={fp.id} 
            className="flex flex-col bg-black/40 border border-white/10 p-4 rounded hover:border-[#00e5ff]/50 transition-colors"
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-bold text-white tracking-wider">{fp.name}</h3>
              <span className={`px-2 py-1 text-xs font-bold rounded bg-[#0a0a0a] border ${
                fp.status.toLowerCase().includes('escalating') || fp.status.toLowerCase().includes('active') 
                  ? 'border-[#ff0040] text-[#ff0040]' 
                  : 'border-[#00ff41] text-[#00ff41]'
              }`}>
                {fp.status.toUpperCase()}
              </span>
            </div>

            {/* Severity Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs mb-1">
                <span>SEVERITY INDEX</span>
                <span>{fp.severity} / 10</span>
              </div>
              <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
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
              <span className="text-xs text-gray-500 py-1">ENTITIES:</span>
              {fp.parties.map((party) => (
                <span 
                  key={party} 
                  className="text-xs px-2 py-1 bg-white/5 text-[#00e5ff] border border-white/10 rounded"
                >
                  {party}
                </span>
              ))}
            </div>

            {/* Background Narrative */}
            <div className="text-sm leading-relaxed border-t border-white/5 pt-3">
              <p className={expandedId === fp.id ? '' : 'line-clamp-2'}>
                {fp.background}
              </p>
              <button 
                onClick={() => toggleExpand(fp.id)}
                className="text-xs text-[#ffbf00] hover:text-[#fff] mt-2 transition-colors uppercase tracking-widest focus:outline-none"
              >
                {expandedId === fp.id ? '[-] Collapse Report' : '[+] Expand Report'}
              </button>
            </div>
          </div>
        ))}
        {flashpoints.length === 0 && (
          <div className="text-center text-gray-500 py-8">NO ACTIVE FLASHPOINTS DETECTED</div>
        )}
      </div>
    </div>
  );
}
