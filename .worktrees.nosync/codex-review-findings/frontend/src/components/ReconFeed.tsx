'use client'

import React, { useState } from 'react';

export interface ReconEntry {
  id: string;
  source: 'SATELLITE' | 'DRONE' | 'AIRCRAFT' | 'GROUND_SENSOR' | 'CYBER' | 'SIGINT' | 'HUMINT' | 'OSINT' | 'ELINT' | 'MASINT';
  timestamp: string;
  location: string;
  observation: string;
  confidence: number;
  image_available: boolean;
  threat_level: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

interface Props {
  feeds: ReconEntry[];
}

const SOURCE_ICONS: Record<string, string> = {
  SATELLITE: '🛰️',
  DRONE: '🛸',
  AIRCRAFT: '✈️',
  GROUND_SENSOR: '📡',
  CYBER: '💻',
  SIGINT: '📡',
  HUMINT: '🕵️',
  OSINT: '🌐',
  ELINT: '📻',
  MASINT: '🔬'
};

const THREAT_COLORS: Record<string, string> = {
  none: 'bg-slate-700',
  low: 'bg-blue-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
  critical: 'bg-red-600 animate-pulse'
};

export const ReconFeed: React.FC<Props> = ({ feeds }) => {
  const [filters, setFilters] = useState({ source: 'all', threat: 'all' });
  const [showImage, setShowImage] = useState<string | null>(null);

  const sorted = [...feeds].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const filtered = sorted.filter(f => {
    if (filters.source !== 'all' && f.source !== filters.source) return false;
    if (filters.threat !== 'all' && f.threat_level !== filters.threat) return false;
    return true;
  });

  const highThreatCount = feeds.filter(f => f.threat_level === 'high' || f.threat_level === 'critical').length;

  return (
    <div className="w-full bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest">Reconnaissance</span>
            <h2 className="text-lg font-black text-white uppercase tracking-tight">Live Recon Feed</h2>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[8px] text-green-500 font-bold uppercase">Live</span>
          </div>
        </div>
        <div className="flex gap-6 text-right">
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-600 font-bold uppercase">Observations</span>
            <span className="text-lg font-black text-white">{feeds.length}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-600 font-bold uppercase">High Threat</span>
            <span className="text-lg font-black text-red-400">{highThreatCount}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-600 font-bold uppercase">Active Sensors</span>
            <span className="text-lg font-black text-cyan-400">{new Set(feeds.map(f => f.source)).size}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3 bg-slate-900/10 border-b border-slate-800/50 flex gap-3 shrink-0">
        <select value={filters.source} onChange={e => setFilters(f => ({ ...f, source: e.target.value }))}
          className="bg-slate-950 border border-slate-800 text-[9px] uppercase font-bold text-slate-400 px-2 py-1 rounded">
          <option value="all">ALL SOURCES</option>
          {['SATELLITE', 'DRONE', 'AIRCRAFT', 'GROUND_SENSOR', 'CYBER', 'SIGINT', 'HUMINT', 'OSINT', 'ELINT', 'MASINT'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.threat} onChange={e => setFilters(f => ({ ...f, threat: e.target.value }))}
          className="bg-slate-950 border border-slate-800 text-[9px] uppercase font-bold text-slate-400 px-2 py-1 rounded">
          <option value="all">ALL THREATS</option>
          {['none', 'low', 'medium', 'high', 'critical'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
        <div className="flex-1" />
        <span className="text-[8px] text-slate-700 uppercase font-bold self-center">Last Updated: <span className="text-slate-500">{sorted[0]?.timestamp || 'N/A'}</span></span>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto max-h-[400px]">
        {filtered.map(entry => (
          <div key={entry.id} className="flex border-b border-slate-800/30 hover:bg-slate-900/20 transition-colors">
            {/* Threat Strip */}
            <div className={`w-1 shrink-0 ${THREAT_COLORS[entry.threat_level]}`} />
            <div className="flex-1 p-3 flex items-start gap-3">
              <span className="text-lg shrink-0">{SOURCE_ICONS[entry.source]}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase">{entry.source}</span>
                  <span className="text-[8px] text-slate-600">{entry.timestamp}</span>
                  <span className="text-[8px] text-slate-500 italic">{entry.location}</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-relaxed">{entry.observation}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${entry.confidence > 80 ? 'bg-green-950/30 text-green-400' : entry.confidence > 50 ? 'bg-amber-950/30 text-amber-400' : 'bg-red-950/30 text-red-400'}`}>
                  {entry.confidence}%
                </span>
                {entry.image_available && (
                  <button onClick={() => setShowImage(showImage === entry.id ? null : entry.id)}
                    className="text-[8px] text-cyan-500 hover:text-cyan-400 flex items-center gap-1">
                    📷 IMG
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Image Modal */}
      {showImage && (
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="h-40 bg-slate-950 border-2 border-dashed border-slate-700 rounded flex flex-col items-center justify-center">
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">CLASSIFIED IMAGE</span>
            <span className="text-[8px] text-slate-700 mt-1">Access restricted — SCI clearance required</span>
          </div>
        </div>
      )}
    </div>
  );
};
