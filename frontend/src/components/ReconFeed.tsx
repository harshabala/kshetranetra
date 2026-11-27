'use client'

import React, { useState } from 'react';
import { FilterSelect } from '@/components/ui';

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
  high: 'bg-hostile',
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
    <div className="w-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-4 bg-canvas-soft border-b border-hairline flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Reconnaissance</span>
            <h2 className="text-lg font-normal text-ink uppercase tracking-tight">Live Recon Feed</h2>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-accent-breeze rounded-full animate-pulse" />
            <span className="text-[11px] text-accent-breeze font-normal uppercase">Live</span>
          </div>
        </div>
        <div className="flex gap-6 text-right">
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">Observations</span>
            <span className="text-lg font-normal text-ink">{feeds.length}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">High Threat</span>
            <span className="text-lg font-normal text-hostile">{highThreatCount}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">Active Sensors</span>
            <span className="text-lg font-normal text-accent-breeze">{new Set(feeds.map(f => f.source)).size}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3 bg-canvas-card/10 border-b border-hairline/50 flex gap-3 shrink-0">
        <FilterSelect label="Filter recon by source" value={filters.source} onChange={e => setFilters(f => ({ ...f, source: e.target.value }))}
          className="bg-slate-950 uppercase text-body px-2 py-1">
          <option value="all">ALL SOURCES</option>
          {['SATELLITE', 'DRONE', 'AIRCRAFT', 'GROUND_SENSOR', 'CYBER', 'SIGINT', 'HUMINT', 'OSINT', 'ELINT', 'MASINT'].map(s => <option key={s} value={s}>{s}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter recon by threat level" value={filters.threat} onChange={e => setFilters(f => ({ ...f, threat: e.target.value }))}
          className="bg-slate-950 uppercase text-body px-2 py-1">
          <option value="all">ALL THREATS</option>
          {['none', 'low', 'medium', 'high', 'critical'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </FilterSelect>
        <div className="flex-1" />
        <span className="text-[11px] text-slate-700 uppercase font-normal self-center">Last Updated: <span className="text-body-mid">{sorted[0]?.timestamp || 'N/A'}</span></span>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto max-h-[400px]">
        {filtered.map(entry => (
          <div key={entry.id} className="flex border-b border-hairline/30 hover:bg-canvas-card/20 transition-colors">
            {/* Threat Strip */}
            <div className={`w-1 shrink-0 ${THREAT_COLORS[entry.threat_level]}`} />
            <div className="flex-1 p-3 flex items-start gap-3">
              <span className="text-lg shrink-0">{SOURCE_ICONS[entry.source]}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[11px] font-normal text-body-mid uppercase">{entry.source}</span>
                  <span className="text-[11px] text-body-mid">{entry.timestamp}</span>
                  <span className="text-[11px] text-body-mid italic">{entry.location}</span>
                </div>
                <p className="text-[11px] text-body leading-relaxed">{entry.observation}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className={`text-[11px] font-normal px-1.5 py-0.5 rounded ${entry.confidence > 80 ? 'bg-green-950/30 text-accent-breeze' : entry.confidence > 50 ? 'bg-amber-950/30 text-accent-sunset-soft' : 'bg-canvas-soft text-hostile'}`}>
                  {entry.confidence}%
                </span>
                {entry.image_available && (
                  <button onClick={() => setShowImage(showImage === entry.id ? null : entry.id)}
                    className="text-[11px] text-accent-breeze hover:text-accent-breeze flex items-center gap-1">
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
        <div className="p-4 border-t border-hairline bg-canvas-soft">
          <div className="h-40 bg-slate-950 border-2 border-dashed border-hairline rounded flex flex-col items-center justify-center">
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">CLASSIFIED IMAGE</span>
            <span className="text-[11px] text-slate-700 mt-1">Access restricted — SCI clearance required</span>
          </div>
        </div>
      )}
    </div>
  );
};
