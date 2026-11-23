'use client'

import React, { useState } from 'react';

interface SpectrumBand {
  frequency_band: string;
  usage: string;
  status: 'clear' | 'contested' | 'jammed' | 'denied';
}

interface EWAsset {
  name: string;
  type: 'jammer' | 'interceptor' | 'decoy' | 'cyber';
  range_km: number;
  status: 'active' | 'standby' | 'damaged';
}

interface Threat {
  source: string;
  type: string;
  frequency: string;
  power_dbm: number;
  bearing_deg: number;
}

interface Props {
  spectrum: SpectrumBand[];
  ew_assets: EWAsset[];
  threats: Threat[];
}

const SPECTRUM_COLORS: Record<string, string> = {
  clear: 'bg-accent-breeze',
  contested: 'bg-amber-500',
  jammed: 'bg-hostile',
  denied: 'bg-red-900'
};

const ASSET_ICONS: Record<string, string> = {
  jammer: '📻',
  interceptor: '🎯',
  decoy: '🪤',
  cyber: '💻'
};

const ASSET_STATUS_COLORS: Record<string, string> = {
  active: 'text-accent-breeze border-hairline',
  standby: 'text-accent-breeze border-blue-800',
  damaged: 'text-hostile border-hairline'
};

export const ElectronicWarfare: React.FC<Props> = ({ spectrum, ew_assets, threats }) => {
  const [emcon, setEmcon] = useState<'FULL' | 'LIMITED' | 'MINIMAL' | 'SILENT'>('FULL');

  const jammedCount = spectrum.filter(s => s.status === 'jammed' || s.status === 'denied').length;
  const jammingEffectiveness = ew_assets.filter(a => a.type === 'jammer' && a.status === 'active').length > 0
    ? Math.min(95, 40 + ew_assets.filter(a => a.status === 'active').length * 12)
    : 0;

  return (
    <div className="w-full bg-canvas text-accent-breeze font-mono border border-hairline rounded-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-green-950/10 border-b border-hairline/20 flex justify-between items-center">
        <div>
          <span className="text-[11px] text-green-700 font-normal uppercase tracking-caption-mono-sm">Electronic Warfare</span>
          <h2 className="text-lg font-normal text-accent-breeze uppercase tracking-tight">Spectrum Dominance</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[11px] text-accent-breeze font-normal uppercase">EMCON Level</span>
            <div className="flex gap-1 mt-1">
              {(['FULL', 'LIMITED', 'MINIMAL', 'SILENT'] as const).map(level => (
                <button key={level} onClick={() => setEmcon(level)}
                  className={`px-2 py-0.5 text-[11px] font-normal border rounded transition-all ${emcon === level ? 'bg-canvas-soft border-accent-breeze text-accent-breeze' : 'border-hairline text-accent-breeze hover:text-accent-breeze'}`}>
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-8">
        {/* Spectrum Display */}
        <div>
          <span className="text-[11px] font-normal text-green-700 uppercase tracking-caption-mono-sm block mb-3">Frequency Spectrum</span>
          <div className="space-y-2">
            {spectrum.map((band, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-[11px] text-green-600 w-20 shrink-0 truncate">{band.frequency_band}</span>
                <div className="flex-1 h-4 bg-canvas-soft rounded overflow-hidden relative">
                  <div className={`h-full ${SPECTRUM_COLORS[band.status]} transition-all duration-500`}
                    style={{ width: band.status === 'clear' ? '100%' : band.status === 'contested' ? '60%' : band.status === 'jammed' ? '30%' : '10%', opacity: 0.6 }} />
                  <span className="absolute inset-0 flex items-center px-2 text-[11px] text-green-300 font-normal">{band.usage}</span>
                </div>
                <span className={`text-[11px] font-normal uppercase px-1.5 py-0.5 rounded ${band.status === 'clear' ? 'text-accent-breeze' : band.status === 'contested' ? 'text-accent-sunset-soft' : 'text-hostile'}`}>
                  {band.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Threat Direction Indicator */}
          <div>
            <span className="text-[11px] font-normal text-green-700 uppercase tracking-caption-mono-sm block mb-3">Threat Bearing</span>
            <div className="relative">
              <svg width="240" height="240" viewBox="0 0 240 240" className="mx-auto">
                {/* Compass Rose */}
                <circle cx="120" cy="120" r="100" fill="none" stroke="#14532d" strokeWidth="0.5" />
                <circle cx="120" cy="120" r="70" fill="none" stroke="#14532d" strokeWidth="0.3" />
                <circle cx="120" cy="120" r="40" fill="none" stroke="#14532d" strokeWidth="0.3" />
                {/* Cardinal Lines */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line key={deg}
                      x1={120 + Math.sin(rad) * 35} y1={120 - Math.cos(rad) * 35}
                      x2={120 + Math.sin(rad) * 105} y2={120 - Math.cos(rad) * 105}
                      stroke="#14532d" strokeWidth="0.3" />
                  );
                })}
                {/* Cardinal Labels */}
                {[{ d: 0, l: 'N' }, { d: 90, l: 'E' }, { d: 180, l: 'S' }, { d: 270, l: 'W' }].map(({ d, l }) => {
                  const rad = (d * Math.PI) / 180;
                  return (
                    <text key={l} x={120 + Math.sin(rad) * 112} y={120 - Math.cos(rad) * 112 + 3}
                      fill="#22c55e" fontSize="11" textAnchor="middle" fontFamily="monospace" fontWeight="bold">{l}</text>
                  );
                })}
                {/* Threat Arrows */}
                {threats.map((t, i) => {
                  const rad = (t.bearing_deg * Math.PI) / 180;
                  const len = Math.min(90, 30 + t.power_dbm * 0.5);
                  const x2 = 120 + Math.sin(rad) * len;
                  const y2 = 120 - Math.cos(rad) * len;
                  return (
                    <g key={i}>
                      <line x1="120" y1="120" x2={x2} y2={y2} stroke="#ef4444" strokeWidth="2" opacity="0.8" />
                      <circle cx={x2} cy={y2} r="3" fill="#ef4444" />
                    </g>
                  );
                })}
                <circle cx="120" cy="120" r="3" fill="#22c55e" />
              </svg>
            </div>
          </div>

          {/* EW Assets & Threats */}
          <div className="space-y-6">
            <div>
              <span className="text-[11px] font-normal text-green-700 uppercase tracking-caption-mono-sm block mb-3">EW Assets</span>
              <div className="space-y-2">
                {ew_assets.map((asset, i) => (
                  <div key={i} className={`p-2 border rounded flex items-center gap-2 ${ASSET_STATUS_COLORS[asset.status]}`}>
                    <span className="text-sm">{ASSET_ICONS[asset.type]}</span>
                    <div className="flex-1">
                      <span className="text-[11px] font-normal block">{asset.name}</span>
                      <span className="text-[11px] opacity-60">{asset.type} | {asset.range_km}km</span>
                    </div>
                    <span className="text-[11px] font-normal uppercase">{asset.status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Jamming Effectiveness */}
            <div className="p-3 bg-green-950/10 border border-hairline/20 rounded">
              <span className="text-[11px] font-normal text-green-700 uppercase block mb-2">Jamming Effectiveness</span>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-green-950/30 rounded-full overflow-hidden">
                  <div className="h-full bg-accent-breeze transition-all duration-500" style={{ width: `${jammingEffectiveness}%` }} />
                </div>
                <span className="text-sm font-normal text-accent-breeze">{jammingEffectiveness}%</span>
              </div>
            </div>

            {/* Threat List */}
            <div>
              <span className="text-[11px] font-normal text-green-700 uppercase tracking-caption-mono-sm block mb-2">Detected Emissions</span>
              <div className="space-y-1">
                {threats.map((t, i) => (
                  <div key={i} className="flex items-center gap-2 text-[11px] text-accent-breeze">
                    <span className="text-hostile font-normal">{t.bearing_deg}°</span>
                    <span className="flex-1 truncate">{t.source} ({t.type})</span>
                    <span className="text-green-600">{t.power_dbm}dBm</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
