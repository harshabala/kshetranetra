'use client'

import React from 'react';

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
    ? { bg: 'bg-green-900/30', border: 'border-green-700', text: 'text-green-400' }
    : report.outcome === 'STALEMATE'
    ? { bg: 'bg-yellow-900/30', border: 'border-yellow-700', text: 'text-yellow-400' }
    : { bg: 'bg-red-900/30', border: 'border-red-700', text: 'text-red-400' };

  const renderForceTable = () => {
    const sideACommitted = report.forces_committed.side_a;
    const sideBCommitted = report.forces_committed.side_b;
    const sideACas = report.casualties.side_a;
    const sideBCas = report.casualties.side_b;
    const keys = Array.from(new Set([...Object.keys(sideACommitted), ...Object.keys(sideBCommitted)]));
    return (
      <table className="w-full text-[9px]">
        <thead>
          <tr className="border-b border-slate-800">
            <th className="text-left text-slate-600 font-black uppercase p-2">Category</th>
            <th className="text-center text-blue-400 font-black uppercase p-2">Side A Committed</th>
            <th className="text-center text-blue-400 font-black uppercase p-2">Side A Lost</th>
            <th className="text-center text-red-400 font-black uppercase p-2">Side B Committed</th>
            <th className="text-center text-red-400 font-black uppercase p-2">Side B Lost</th>
          </tr>
        </thead>
        <tbody>
          {keys.map(k => (
            <tr key={k} className="border-b border-slate-900">
              <td className="p-2 text-slate-400 capitalize">{k.replace(/_/g, ' ')}</td>
              <td className="p-2 text-center text-white font-bold">{sideACommitted[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-red-300 font-bold">{sideACas[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-white font-bold">{sideBCommitted[k]?.toLocaleString() || '—'}</td>
              <td className="p-2 text-center text-red-300 font-bold">{sideBCas[k]?.toLocaleString() || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono">
      {/* Classification Banner */}
      <div className="bg-red-900/40 border-b border-red-800 py-1 text-center">
        <span className="text-[8px] font-black text-red-300 tracking-[0.5em] uppercase">SECRET // NOFORN // WARGAME</span>
      </div>

      {/* Header */}
      <div className="p-6 border-b border-slate-800">
        <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest block mb-1">After-Action Report</span>
        <h2 className="text-xl font-black text-white uppercase">{report.scenario_name}</h2>
        <div className="flex items-center gap-4 mt-2">
          <span className="text-[9px] text-slate-500">Duration: <b className="text-white">{report.duration_turns} turns</b></span>
          <span className="text-[9px] text-slate-500">Date: <b className="text-white">{new Date().toLocaleDateString()}</b></span>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="p-6 border-b border-slate-800">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">1. Executive Summary</h3>
        <div className="flex items-center gap-4">
          <span className={`px-4 py-2 text-xs font-black uppercase border rounded ${outcomeBadge.bg} ${outcomeBadge.border} ${outcomeBadge.text}`}>
            {report.outcome}
          </span>
          <span className="text-[10px] text-slate-400">Victor: <b className="text-white">{report.winner}</b></span>
        </div>
      </div>

      {/* Force Comparison */}
      <div className="p-6 border-b border-slate-800">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">2. Force Comparison — Before & After</h3>
        {renderForceTable()}
      </div>

      {/* Key Events */}
      <div className="p-6 border-b border-slate-800">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">3. Key Events Timeline</h3>
        <div className="space-y-0">
          {report.key_events.map((evt, i) => (
            <div key={i} className="flex gap-3 relative">
              <div className="flex flex-col items-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-cyan-500 mt-1" />
                {i < report.key_events.length - 1 && <div className="w-[1px] flex-1 bg-slate-800" />}
              </div>
              <div className="pb-3">
                <span className="text-[7px] text-cyan-600 font-black">TURN {evt.turn}</span>
                <p className="text-[9px] text-white font-bold">{evt.description}</p>
                <p className="text-[8px] text-slate-500 italic">{evt.impact}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lessons Learned */}
      <div className="p-6 border-b border-slate-800">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">4. Lessons Learned</h3>
        <ol className="space-y-1.5">
          {report.lessons_learned.map((l, i) => (
            <li key={i} className="flex gap-2 text-[9px]">
              <span className="text-cyan-600 font-black shrink-0">{i + 1}.</span>
              <span className="text-slate-400">{l}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Strategic Assessment */}
      <div className="p-6 border-b border-slate-800">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">5. Strategic Assessment</h3>
        <p className="text-[10px] text-slate-400 leading-relaxed">{report.strategic_assessment}</p>
      </div>

      {/* Actions */}
      <div className="p-4 flex gap-3">
        <button className="px-4 py-2 text-[9px] font-black uppercase border border-cyan-700 text-cyan-400 rounded hover:bg-cyan-900/30">
          📄 Export AAR
        </button>
        <button className="px-4 py-2 text-[9px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:bg-slate-800">
          🖨️ Print
        </button>
      </div>

      {/* Classification Footer */}
      <div className="bg-red-900/40 border-t border-red-800 py-1 text-center">
        <span className="text-[8px] font-black text-red-300 tracking-[0.5em] uppercase">SECRET // NOFORN // WARGAME</span>
      </div>
    </div>
  );
};
