'use client'

import React from 'react';
import SimulationDisclaimer from '@/components/legal/SimulationDisclaimer';

interface AARReport {
  scenario_name: string; duration_turns: number; outcome: string; winner: string;
  forces_committed: { side_a: any; side_b: any };
  casualties: { side_a: any; side_b: any };
  key_events: Array<{ turn: number; description: string; impact: string }>;
  lessons_learned: string[];
  strategic_assessment: string;
  maps_and_diagrams: string[];
}

interface Props { report: AARReport; }

export const AfterActionReport: React.FC<Props> = ({ report }) => {
  const outcomeBadge = report.outcome === 'DECISIVE VICTORY' || report.outcome === 'VICTORY'
    ? { bg: 'bg-canvas-soft', border: 'border-green-700', text: 'text-accent-breeze' }
    : report.outcome === 'STALEMATE'
    ? { bg: 'bg-canvas-soft', border: 'border-yellow-700', text: 'text-accent-sunset-soft' }
    : { bg: 'bg-canvas-soft', border: 'border-red-700', text: 'text-hostile' };

  const renderForceTable = () => {
    const sideACommitted = report.forces_committed.side_a;
    const sideBCommitted = report.forces_committed.side_b;
    const sideACas = report.casualties.side_a;
    const sideBCas = report.casualties.side_b;
    const keys = Array.from(new Set([...Object.keys(sideACommitted), ...Object.keys(sideBCommitted)]));
    return (
      <table className="w-full text-[11px]">
        <thead>
          <tr className="border-b border-hairline">
            <th className="text-left text-body-mid font-normal uppercase p-2">Category</th>
            <th className="text-center text-accent-breeze font-normal uppercase p-2">Side A Committed</th>
            <th className="text-center text-accent-breeze font-normal uppercase p-2">Side A Lost</th>
            <th className="text-center text-hostile font-normal uppercase p-2">Side B Committed</th>
            <th className="text-center text-hostile font-normal uppercase p-2">Side B Lost</th>
          </tr>
        </thead>
        <tbody>
          {keys.map(k => (
            <tr key={k} className="border-b border-slate-900">
              <td className="p-2 text-body capitalize">{k.replace(/_/g, ' ')}</td>
              <td className="p-2 text-center text-ink font-normal">{sideACommitted[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-hostile font-normal">{sideACas[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-ink font-normal">{sideBCommitted[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-hostile font-normal">{sideBCas[k]?.toLocaleString() || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="bg-canvas border border-hairline rounded-sm overflow-hidden font-mono">
      {/* Classification Banner */}
      <div className="bg-red-900/40 border-b border-hairline py-1 text-center">
        <span className="text-[11px] font-normal text-hostile tracking-caption-mono-sm uppercase">SECRET // NOFORN // WARGAME</span>
      </div>

      <div className="px-4 py-3 border-b border-hairline">
        <SimulationDisclaimer />
      </div>

      {/* Header */}
      <div className="p-6 border-b border-hairline">
        <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-1">After-Action Report</span>
        <h2 className="text-xl font-normal text-ink uppercase">{report.scenario_name}</h2>
        <div className="flex items-center gap-4 mt-2">
          <span className="text-[11px] text-body-mid">Duration: <b className="text-ink">{report.duration_turns} turns</b></span>
          <span className="text-[11px] text-body-mid">Date: <b className="text-ink">{new Date().toLocaleDateString()}</b></span>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="p-6 border-b border-hairline">
        <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-3">1. Executive Summary</h3>
        <div className="flex items-center gap-4">
          <span className={`px-4 py-2 text-xs font-normal uppercase border rounded ${outcomeBadge.bg} ${outcomeBadge.border} ${outcomeBadge.text}`}>
            {report.outcome}
          </span>
          <span className="text-[11px] text-body">Victor: <b className="text-ink">{report.winner}</b></span>
        </div>
      </div>

      {/* Force Comparison */}
      <div className="p-6 border-b border-hairline">
        <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-3">2. Force Comparison — Before & After</h3>
        {renderForceTable()}
      </div>

      {/* Key Events */}
      <div className="p-6 border-b border-hairline">
        <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-3">3. Key Events Timeline</h3>
        <div className="space-y-0">
          {report.key_events.map((evt, i) => (
            <div key={i} className="flex gap-3 relative">
              <div className="flex flex-col items-center shrink-0">
                <div className="w-2 h-2 bg-accent-breeze mt-1" />
                {i < report.key_events.length - 1 && <div className="w-[1px] flex-1 bg-slate-800" />}
              </div>
              <div className="pb-3">
                <span className="text-[11px] text-cyan-600 font-normal">TURN {evt.turn}</span>
                <p className="text-[11px] text-ink font-normal">{evt.description}</p>
                <p className="text-[11px] text-body-mid italic">{evt.impact}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lessons Learned */}
      <div className="p-6 border-b border-hairline">
        <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-3">4. Lessons Learned</h3>
        <ol className="space-y-1.5">
          {report.lessons_learned.map((l, i) => (
            <li key={i} className="flex gap-2 text-[11px]">
              <span className="text-cyan-600 font-normal shrink-0">{i + 1}.</span>
              <span className="text-body">{l}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Strategic Assessment */}
      <div className="p-6 border-b border-hairline">
        <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-3">5. Strategic Assessment</h3>
        <p className="text-[11px] text-body leading-relaxed">{report.strategic_assessment}</p>
      </div>

      {/* Actions */}
      <div className="p-4 flex gap-3">
        <button className="px-4 py-2 text-[11px] font-normal uppercase border border-cyan-700 text-accent-breeze rounded hover:bg-canvas-soft inline-flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
          Export AAR
        </button>
        <button className="px-4 py-2 text-[11px] font-normal uppercase border border-hairline text-body rounded hover:bg-slate-800 inline-flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>
          Print
        </button>
      </div>

      <div className="px-4 py-3 border-t border-hairline">
        <SimulationDisclaimer />
      </div>

      {/* Classification Footer */}
      <div className="bg-red-900/40 border-t border-hairline py-1 text-center">
        <span className="text-[11px] font-normal text-hostile tracking-caption-mono-sm uppercase">SECRET // NOFORN // WARGAME</span>
      </div>
    </div>
  );
};
