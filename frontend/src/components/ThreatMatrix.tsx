'use client';

import React, { useState, useMemo } from 'react';

export interface ThreatData {
  source: string;
  target: string;
  type: 'conventional' | 'nuclear' | 'cyber' | 'economic' | 'hybrid' | string;
  severity: number;    // Assumed 1-10
  probability: number; // Assumed 0-1 (e.g., 0.8) or 0-100%
  description?: string;
}

export interface ThreatMatrixProps {
  threats: ThreatData[];
}

const getThreatIcon = (type: string) => {
  switch (type.toLowerCase()) {
    case 'conventional':
      return <svg className="w-3.5 h-3.5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'nuclear':
      return <svg className="w-3.5 h-3.5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="2" /><path d="M12 2a10 10 0 0 1 8.66 5l-4.33 2.5A5 5 0 0 0 12 7V2Z" /><path d="M20.66 17a10 10 0 0 1-17.32 0l4.33-2.5a5 5 0 0 0 8.66 0l4.33 2.5Z" /><path d="M3.34 7A10 10 0 0 1 12 2v5a5 5 0 0 0-4.33 2.5L3.34 7Z" /></svg>;
    case 'cyber': return '▣';
    case 'economic':
      return <svg className="w-3.5 h-3.5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><line x1="12" x2="12" y1="2" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>;
    case 'hybrid': return '◈';
    default:
      return <svg className="w-3.5 h-3.5 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4M12 17h.01" /></svg>;
  }
};

const getThreatColor = (type: string) => {
  switch (type.toLowerCase()) {
    case 'conventional': return 'text-accent-sunset';
    case 'nuclear': return 'text-hostile font-normal animate-[pulse_2s_infinite]';
    case 'cyber': return 'text-accent-breeze';
    case 'economic': return 'text-emerald-400';
    case 'hybrid': return 'text-purple-400';
    default: return 'text-zinc-400';
  }
};

export function ThreatMatrix({ threats }: ThreatMatrixProps) {
  const [selectedCell, setSelectedCell] = useState<{ source: string; target: string } | null>(null);

  // Extract unique countries
  const countries = useMemo(() => {
    const set = new Set<string>();
    threats.forEach(t => {
      set.add(t.source);
      set.add(t.target);
    });
    return Array.from(set).sort();
  }, [threats]);

  // Group threats by source-target pair
  const threatGroups = useMemo(() => {
    const map = new Map<string, ThreatData[]>();
    threats.forEach(t => {
      const key = `${t.source}-${t.target}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    });
    return map;
  }, [threats]);

  // Handle cell click
  const handleCellClick = (source: string, target: string) => {
    const key = `${source}-${target}`;
    if (threatGroups.has(key)) {
      setSelectedCell({ source, target });
    } else {
      setSelectedCell(null);
    }
  };

  const getCellColor = (source: string, target: string) => {
    if (source === target) return 'bg-canvas-card/10 border border-zinc-900/10 opacity-50 cursor-not-allowed';
    
    const key = `${source}-${target}`;
    const cellThreats = threatGroups.get(key);
    
    if (!cellThreats || cellThreats.length === 0) {
      return 'bg-canvas-card/40 border border-hairline hover:bg-zinc-800/60 cursor-pointer';
    }

    // Determine max intensity = max(severity * probability)
    // Assuming severity max 10, prob max 1.0 (or 100). Let's assume severity * prob range is up to 10
    // If probabilty is given as 0-100, we'll divide by 100.
    const maxIntensity = Math.max(...cellThreats.map(t => {
      const p = t.probability > 1 ? t.probability / 100 : t.probability;
      return t.severity * p; 
    }));

    // intensity scale 0 to 10
    const ratio = Math.min(Math.max(maxIntensity / 10, 0), 1);
    
    // Background color ranges from transparent to a dark red/orange based on ratio
    return `bg-rose-950/[${ratio}] border border-rose-900/${Math.max(20, Math.round(ratio * 100))} hover:bg-rose-900/${Math.min(100, Math.round(ratio * 100 + 20))} cursor-pointer`;
  };

  const selectedThreats = selectedCell ? threatGroups.get(`${selectedCell.source}-${selectedCell.target}`) : null;

  return (
    <div className="w-full h-full flex flex-col lg:flex-row gap-6 bg-canvas border border-cyan-900/40 p-4 md:p-6 rounded-sm font-sans">
      
      {/* Matrix Section */}
      <div className="flex-1 overflow-hidden flex flex-col min-w-0">
          <h2 className="text-xl font-normal tracking-caption-mono-sm text-accent-breeze uppercase mb-4 shrink-0 flex items-center justify-between">
          Threat Matrix Map
          <span className="text-xs text-body-mid font-mono font-normal">SOURCE → TARGET</span>
        </h2>
        
        <div className="flex-1 overflow-auto custom-scrollbar pr-2 pb-2">
          {countries.length > 0 ? (
            <table className="w-full border-collapse text-left min-w-max">
              <thead className="sticky top-0 z-20 bg-canvas border-b-2 border-cyan-900/50">
                <tr>
                  <th className="p-2 sm:p-3 uppercase text-xs font-mono text-body-mid bg-canvas z-30 align-bottom border-r border-hairline">
                    <div className="-rotate-45 translate-y-2 origin-bottom-left whitespace-nowrap opacity-0">Target</div>
                  </th>
                  {countries.map(target => (
                    <th key={`head-${target}`} className="p-2 w-12 sm:w-16 md:w-20 text-center font-mono text-cyan-600 font-normal bg-canvas">
                      <div className="w-full overflow-hidden text-ellipsis px-1 pb-2 border-b-2 border-transparent">
                        {target}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {countries.map(source => (
                  <tr key={`row-${source}`}>
                    <th className="p-2 uppercase text-xs sm:text-sm font-mono text-hostile/80 sticky left-0 z-10 bg-canvas border-r border-hairline text-right pr-4">
                      {source}
                    </th>
                    {countries.map(target => {
                      const key = `${source}-${target}`;
                      const cellThreats = threatGroups.get(key) || [];
                      const isSelected = selectedCell?.source === source && selectedCell?.target === target;

                      return (
                        <td 
                          key={`cell-${key}`} 
                          onClick={() => handleCellClick(source, target)}
                          className={`h-12 w-12 sm:h-16 sm:w-16 transition-all duration-300 relative ${getCellColor(source, target)} ${isSelected ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-zinc-950 z-20' : ''}`}
                        >
                          <div className="absolute inset-0 flex items-center justify-center flex-wrap gap-1 p-1">
                            {cellThreats.slice(0, 4).map((t, idx) => (
                              <span 
                                key={idx} 
                                title={t.type} 
                                className={`text-[11px] sm:text-xs md:text-sm ${getThreatColor(t.type)}`}
                              >
                                {getThreatIcon(t.type)}
                              </span>
                            ))}
                            {cellThreats.length > 4 && (
                              <span className="text-[11px] text-zinc-400">+{cellThreats.length - 4}</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex h-full items-center justify-center text-zinc-600 font-mono">NO THREAT DATA AVAILABLE</div>
          )}
        </div>
      </div>

      {/* Side Panel for Details */}
      <div className="w-full lg:w-80 shrink-0 bg-canvas-card/50 border border-cyan-900/30 rounded-sm flex flex-col overflow-hidden h-[400px] lg:h-auto">
        <div className="p-4 bg-canvas-card border-b border-cyan-900/50">
          <h3 className="text-accent-breeze font-normal uppercase tracking-caption-mono-sm text-sm flex items-center gap-2">
            <span className="w-2 h-2 bg-rose-500 rounded-sm animate-pulse" />
            Threat Analysis
          </h3>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
          {!selectedCell ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-body-mid space-y-4">
              <span className="text-4xl text-zinc-700">◈</span>
              <p className="font-mono text-sm max-w-[200px]">Select a matrix cell to view intelligence briefs & risk vectors.</p>
            </div>
          ) : !selectedThreats || selectedThreats.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-body-mid space-y-2">
              <div className="flex items-center gap-3 font-mono text-xl mb-4">
                <span className="text-hostile">{selectedCell.source}</span>
                <span className="text-zinc-600">→</span>
                <span className="text-accent-breeze">{selectedCell.target}</span>
              </div>
              <p className="font-mono text-sm">NO SIGNIFICANT THREAT DETECTED</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-4 py-2 border-b border-hairline">
                <span className="text-rose-400 font-normal font-mono text-lg">{selectedCell.source}</span>
                <span className="text-body-mid font-mono text-xs">AGAINST</span>
                <span className="text-accent-breeze font-normal font-mono text-lg">{selectedCell.target}</span>
              </div>

              <div className="space-y-4">
                {selectedThreats.map((threat, idx) => {
                  const prob = threat.probability > 1 ? threat.probability / 100 : threat.probability;
                  const intScore = (threat.severity * prob).toFixed(1);
                  
                  return (
                    <div key={idx} className="bg-canvas/80 border border-hairline rounded p-3 relative overflow-hidden group">
                      {/* Threat category colored border indicator */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-zinc-800 transition-colors" />
                      
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 pl-2">
                          <span className={`text-sm ${getThreatColor(threat.type)}`}>{getThreatIcon(threat.type)}</span>
                          <span className="text-body font-normal text-sm tracking-wide uppercase">{threat.type}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-body-mid uppercase block leading-none mb-1">Risk Score</span>
                          <span className="text-rose-400 font-mono font-normal text-sm">{intScore}/10.0</span>
                        </div>
                      </div>
                      
                      {threat.description && (
                        <p className="text-zinc-400 text-xs mt-3 mb-4 leading-relaxed pl-2 border-l border-hairline/50">
                          {threat.description}
                        </p>
                      )}
                      
                      <div className="grid grid-cols-2 gap-2 text-xs font-mono mt-3 pl-2">
                        <div className="bg-canvas-card rounded p-1.5 border border-hairline/50">
                          <span className="text-body-mid block text-[11px]">SEVERITY</span>
                          <span className="text-accent-sunset-soft font-normal">{threat.severity}/10</span>
                        </div>
                        <div className="bg-canvas-card rounded p-1.5 border border-hairline/50">
                          <span className="text-body-mid block text-[11px]">PROBABILITY</span>
                          <span className="text-accent-sunset-soft font-normal">{(prob * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(24, 24, 27, 0.5); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(8, 145, 178, 0.5); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(34, 211, 238, 0.8); }
      `}} />
    </div>
  );
}
