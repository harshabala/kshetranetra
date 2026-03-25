'use client';

import React from 'react';

interface ImpactMetric {
  label: string;
  value: number;
  unit: string;
  status: 'nominal' | 'elevated' | 'critical';
}

const metrics: ImpactMetric[] = [
  { label: 'Humanitarian Displacement', value: 4.2, unit: 'Million', status: 'critical' },
  { label: 'GDP Growth Drag', value: -1.8, unit: '% Annual', status: 'elevated' },
  { label: 'Supply Chain Latency', value: +28, unit: 'Days', status: 'elevated' },
  { label: 'Energy Price Surge', value: +45, unit: '% Change', status: 'critical' },
  { label: 'Refugee Transit Nodes', value: 84, unit: 'Active', status: 'elevated' }
];

const ConflictImpactAnalysis: React.FC = () => {
  return (
    <div className="font-mono text-sm uppercase space-y-8">
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter leading-none">Strategic Impact Analysis</h3>
          <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest font-bold">Non-Kinetic Collateral Assessment</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-[#ff0040] font-black animate-pulse">SITUATION: VOLATILE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {metrics.map((metric, i) => (
          <div key={i} className={`p-5 border bg-[#111] space-y-4 hover:border-white/20 transition-all ${
            metric.status === 'critical' ? 'border-[#ff0040]/30' : 'border-white/5'
          }`}>
            <div className="text-[9px] text-white/30 font-black leading-tight h-8">{metric.label}</div>
            
            <div className="space-y-1">
              <div className={`text-2xl font-black italic tracking-tighter ${
                metric.status === 'critical' ? 'text-[#ff0040]' :
                metric.status === 'elevated' ? 'text-[#ffbf00]' : 'text-[#00ff41]'
              }`}>
                {metric.value > 0 ? '+' : ''}{metric.value}{metric.unit}
              </div>
              <div className="h-0.5 w-full bg-white/5 overflow-hidden">
                <div 
                  className={`h-full ${
                    metric.status === 'critical' ? 'bg-[#ff0040]' :
                    metric.status === 'elevated' ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                  }`}
                  style={{ width: '60%' }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="p-6 border border-white/10 bg-[#0a0a0a] space-y-4">
          <h4 className="text-xs font-bold text-white mb-4 tracking-widest leading-none">Macro-Economic Feedback</h4>
          <div className="space-y-3">
            {[
              { label: 'Insurance Premiums (Maritime)', change: '+340%', status: 'critical' },
              { label: 'Global Semi-Conductor Lead Time', change: '18 Weeks', status: 'elevated' },
              { label: 'Strategic Grain Reserves', change: '-22%', status: 'critical' }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center text-[10px]">
                <span className="text-white/40 uppercase font-black tracking-tighter">{item.label}</span>
                <span className={`font-bold ${
                  item.status === 'critical' ? 'text-[#ff0040]' : 'text-[#ffbf00]'
                }`}>{item.change}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="p-6 border border-[#ff0040]/20 bg-[#ff0040]/5 space-y-4">
          <h4 className="text-xs font-bold text-[#ff0040] mb-4 tracking-widest leading-none">Humanitarian Drift</h4>
          <p className="text-[10px] text-[#ff0040]/70 leading-relaxed italic normal-case">
            Mass migration corridors are shifting toward the Mediterranean and Himalayan passes. NGO response capability is at 14% saturation due to active kinetic engagement near border nodes.
          </p>
          <div className="pt-2 border-t border-[#ff0040]/10">
            <span className="text-[9px] font-black text-[#ff0040]/40 uppercase tracking-tighter">Priority Areas: SAHEL // EASTERN EUROPE // RED SEA</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ConflictImpactAnalysis;
