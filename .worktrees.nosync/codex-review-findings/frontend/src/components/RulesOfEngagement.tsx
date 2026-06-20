'use client'

import React from 'react';

interface ROE {
  level: 'WEAPONS_FREE' | 'WEAPONS_TIGHT' | 'WEAPONS_HOLD';
  restrictions: string[];
  authorized_targets: string[];
  prohibited_actions: string[];
  escalation_authority: string;
  nuclear_release: 'NOT_AUTHORIZED' | 'PRESIDENTIAL_ONLY' | 'FIELD_COMMANDER';
  special_instructions: string;
}

interface Props { roe: ROE; }

const LEVEL_STYLES: Record<string, { bg: string; border: string; text: string; label: string }> = {
  WEAPONS_FREE: { bg: 'bg-red-900/30', border: 'border-red-700', text: 'text-red-400', label: 'WEAPONS FREE' },
  WEAPONS_TIGHT: { bg: 'bg-amber-900/30', border: 'border-amber-700', text: 'text-amber-400', label: 'WEAPONS TIGHT' },
  WEAPONS_HOLD: { bg: 'bg-green-900/30', border: 'border-green-700', text: 'text-green-400', label: 'WEAPONS HOLD' },
};

const NUCLEAR_STYLES: Record<string, { icon: string; text: string; color: string }> = {
  NOT_AUTHORIZED: { icon: '🔒', text: 'NOT AUTHORIZED', color: 'text-green-400' },
  PRESIDENTIAL_ONLY: { icon: '🔑', text: 'PRESIDENTIAL AUTHORITY ONLY', color: 'text-amber-400' },
  FIELD_COMMANDER: { icon: '⚠️', text: 'FIELD COMMANDER DISCRETION', color: 'text-red-400' },
};

export const RulesOfEngagement: React.FC<Props> = ({ roe }) => {
  const ls = LEVEL_STYLES[roe.level];
  const ns = NUCLEAR_STYLES[roe.nuclear_release];

  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono">
      {/* ROE Banner */}
      <div className={`p-6 ${ls.bg} border-b ${ls.border} text-center`}>
        <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest block mb-1">Current Rules of Engagement</span>
        <h2 className={`text-2xl font-black ${ls.text} uppercase tracking-wider`}>{ls.label}</h2>
      </div>

      <div className="p-4 space-y-4">
        {/* Authorized Targets */}
        <div className="p-3 border border-green-800/40 rounded bg-green-950/10">
          <span className="text-[8px] font-black text-green-400 uppercase tracking-widest block mb-2">✅ Authorized Targets</span>
          <ul className="space-y-1">
            {roe.authorized_targets.map((t, i) => (
              <li key={i} className="text-[9px] text-green-300/70 flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-green-500 shrink-0" />{t}
              </li>
            ))}
          </ul>
        </div>

        {/* Prohibited Actions */}
        <div className="p-3 border border-red-800/40 rounded bg-red-950/10">
          <span className="text-[8px] font-black text-red-400 uppercase tracking-widest block mb-2">🚫 Prohibited Actions</span>
          <ul className="space-y-1">
            {roe.prohibited_actions.map((a, i) => (
              <li key={i} className="text-[9px] text-red-300/70 flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-red-500 shrink-0" />{a}
              </li>
            ))}
          </ul>
        </div>

        {/* Restrictions */}
        <div className="p-3 border border-amber-800/40 rounded bg-amber-950/10">
          <span className="text-[8px] font-black text-amber-400 uppercase tracking-widest block mb-2">⚠️ Restrictions</span>
          <ul className="space-y-1">
            {roe.restrictions.map((r, i) => (
              <li key={i} className="text-[9px] text-amber-300/70 flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-amber-500 shrink-0" />{r}
              </li>
            ))}
          </ul>
        </div>

        {/* Escalation Authority */}
        <div className="p-3 border border-slate-800 rounded">
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Escalation Authority</span>
          <p className="text-[10px] text-white font-bold">{roe.escalation_authority}</p>
        </div>

        {/* Nuclear Release */}
        <div className={`p-4 border rounded ${roe.nuclear_release === 'NOT_AUTHORIZED' ? 'border-green-800/40 bg-green-950/10' : roe.nuclear_release === 'PRESIDENTIAL_ONLY' ? 'border-amber-800/40 bg-amber-950/10' : 'border-red-800/40 bg-red-950/10'}`}>
          <div className="flex items-center gap-3">
            <span className="text-xl">{ns.icon}</span>
            <div>
              <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block">Nuclear Weapons Release Authority</span>
              <span className={`text-sm font-black ${ns.color} uppercase`}>{ns.text}</span>
            </div>
          </div>
        </div>

        {/* Special Instructions */}
        {roe.special_instructions && (
          <div className="p-3 border border-cyan-800/40 rounded bg-cyan-950/10">
            <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest block mb-1">Special Instructions</span>
            <p className="text-[9px] text-cyan-300/70">{roe.special_instructions}</p>
          </div>
        )}

        <button className="w-full py-2 text-[9px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:text-white hover:border-slate-500">
          ⚙️ Modify ROE
        </button>
      </div>
    </div>
  );
};
