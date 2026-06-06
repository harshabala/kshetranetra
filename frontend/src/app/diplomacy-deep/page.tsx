'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Relation {
  country_a: string;
  country_b: string;
  status: string;
  relationship: string;
  trade_volume_usd_billions: number;
  diplomatic_channels: string;
  treaties: string[];
  key_issues: string[];
  tension_index: number;
  last_high_level_meeting: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  allied:   { color: HUD.cyan, bg: 'rgba(0,229,255,0.08)', label: 'ALLIED' },
  friendly: { color: HUD.green, bg: 'rgba(0,255,65,0.06)', label: 'FRIENDLY' },
  neutral:  { color: '#a0a0a0', bg: 'rgba(160,160,160,0.06)', label: 'NEUTRAL' },
  tense:    { color: '#ff9800', bg: 'rgba(255,152,0,0.08)', label: 'TENSE' },
  hostile:  { color: '#ff4040', bg: 'rgba(255,64,64,0.10)', label: 'HOSTILE' },
  at_war:   { color: HUD.red, bg: 'rgba(255,0,64,0.15)', label: 'AT WAR' },
};

export default function DiplomacyDeepDivePage() {
  const { data: relations, loading, error, apiError, isDemoData } = useApiData<Relation[]>('/api/diplomacy', []);
  const [filter, setFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const r = relations || [];
    if (filter === 'all') return r;
    return r.filter(rel => rel.status === filter);
  }, [relations, filter]);

  const stats = useMemo(() => {
    const r = relations || [];
    return {
      total: r.length,
      allied: r.filter(x => x.status === 'allied').length,
      hostile: r.filter(x => x.status === 'hostile' || x.status === 'at_war').length,
      avgTension: r.length ? (r.reduce((s, x) => s + (x.tension_index || 0), 0) / r.length).toFixed(2) : '0.00',
    };
  }, [relations]);

  return (
    <PageWrapper title="DIPLOMATIC DEEP DIVE" subtitle="BILATERAL TENSION INDEX // RELATIONSHIP MATRIX // STRATEGIC POSTURE ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-cyan-400 animate-pulse font-mono text-[10px] uppercase py-2">DECRYPTING_DIPLOMATIC_CABLES...</div>}
        {error && <div className="text-red-500 font-mono text-[10px] uppercase py-2">CHANNEL_FAILURE: {error}</div>}

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'RELATIONSHIPS', value: stats.total, color: '#a0a0a0' },
            { label: 'ALLIED PAIRS', value: stats.allied, color: HUD.cyan },
            { label: 'HOSTILE / AT WAR', value: stats.hostile, color: HUD.red },
            { label: 'AVG TENSION IDX', value: stats.avgTension, color: '#ff9800' },
          ].map(s => (
            <div key={s.label} className="border border-white/5 bg-black/40 p-5 text-center">
              <div className="text-[8px] text-white/20 uppercase font-black tracking-widest mb-2">{s.label}</div>
              <div className="text-3xl font-black italic" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap gap-2">
          {['all', 'allied', 'friendly', 'neutral', 'tense', 'hostile', 'at_war'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 text-[9px] uppercase font-black border transition-all ${
                filter === f
                  ? 'border-white/30 text-white bg-white/10'
                  : 'border-white/5 text-white/30 hover:border-white/20 hover:text-white/60'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Relations Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filtered.map((rel, i) => {
            const cfg = STATUS_CONFIG[rel.status] || STATUS_CONFIG['neutral'];
            const tensionPct = Math.round((rel.tension_index || 0) * 100);
            return (
              <div key={i} className="border border-white/5 hover:border-white/20 bg-black/30 p-6 transition-all group relative overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-1" style={{ backgroundColor: cfg.color, opacity: 0.5 }} />

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-xl font-black text-white italic tracking-tighter">
                      {rel.country_a} <span className="text-white/20 font-mono text-xs">⇌</span> {rel.country_b}
                    </div>
                    <div className="text-[8px] text-white/30 font-mono uppercase tracking-widest mt-0.5">
                      Last Contact: {rel.last_high_level_meeting}
                    </div>
                  </div>
                  <span className="text-[9px] font-black uppercase px-2 py-1 border" style={{ color: cfg.color, borderColor: cfg.color + '40', backgroundColor: cfg.bg }}>
                    {cfg.label}
                  </span>
                </div>

                {/* Tension Bar */}
                <div className="space-y-1 mb-4">
                  <div className="flex justify-between text-[8px] font-mono text-white/30">
                    <span>TENSION INDEX</span>
                    <span className="font-black" style={{ color: cfg.color }}>{tensionPct}%</span>
                  </div>
                  <div className="w-full h-1 bg-white/5 overflow-hidden">
                    <div className="h-full transition-all duration-1000" style={{ width: `${tensionPct}%`, backgroundColor: cfg.color + '60' }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-[9px]">
                  <div className="space-y-2">
                    <div className="text-white/20 uppercase font-black">Trade Volume</div>
                    <div className="text-white font-black">${rel.trade_volume_usd_billions}B</div>
                    <div className="text-white/20 uppercase font-black mt-2">Channels</div>
                    <div className="text-white/60 font-mono uppercase">{rel.diplomatic_channels}</div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-white/20 uppercase font-black">Active Treaties</div>
                    <div className="flex flex-wrap gap-1">
                      {rel.treaties.slice(0, 3).map((t, ti) => (
                        <span key={ti} className="bg-white/5 text-white/50 px-1 py-0.5 text-[8px] font-mono">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {rel.key_issues?.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-white/5 space-y-1">
                    {rel.key_issues.slice(0, 2).map((issue, ii) => (
                      <div key={ii} className="flex items-start gap-2 text-[9px] text-white/40 italic">
                        <span className="text-red-500/60 mt-0.5">▸</span>{issue}
                      </div>
                    ))}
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
