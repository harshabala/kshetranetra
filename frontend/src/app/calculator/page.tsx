'use client'

import React from 'react';
import { StrategicCalculator } from '@/components/StrategicCalculator';
import { AIAdvisor } from '@/components/AIAdvisor';

export default function CalculatorPage() {
  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-8 font-mono">
      <div className="border-b border-slate-800 pb-8 flex justify-between items-end">
        <div>
          <div className="text-blue-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Tactical Ops</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Strategic Force Calculator
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            Analyze global force balances and combat power ratios using Lanchester's Square Law modeling. 
            Assess theater-level dominance and escalation triggers.
          </p>
        </div>
        <div className="hidden lg:block text-right">
          <div className="text-[10px] text-slate-700 font-bold uppercase mb-1">Compute Node: TRIDENT_V4</div>
          <div className="text-xs text-blue-900 font-black">STABILITY: 98.4%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
          <div className="bg-slate-900/20 p-4 border border-slate-800 rounded-sm">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 py-1 px-2 border-l-2 border-blue-500 bg-blue-500/5">Primary Comparison: NATO vs CSTO (Simulation)</h3>
            <StrategicCalculator />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="p-4 bg-slate-900/40 border border-slate-800 flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 uppercase">NATO Combined Force (Active)</span>
                <span className="text-2xl font-black text-blue-500">3.4M PERSONNEL</span>
             </div>
             <div className="p-4 bg-slate-900/40 border border-slate-800 flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 uppercase">CSTO Combined Force (Active)</span>
                <span className="text-2xl font-black text-red-500">1.2M PERSONNEL</span>
             </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
            <span className="w-1 h-3 bg-emerald-500" /> Strategic Advisor Chat
          </h3>
          <AIAdvisor />
          <div className="p-4 bg-slate-900/50 border border-slate-800 rounded text-[10px] text-slate-500 leading-relaxed uppercase">
            <span className="text-emerald-500 font-bold">INFO:</span> Advisor uses heuristic modeling based on Lanchester's Square Law. Quality multipliers are derived from national defense spending and technological indices. Accuracy may vary in asymmetrical unconventional warfare scenarios.
          </div>
        </div>
      </div>
    </div>
  );
}
