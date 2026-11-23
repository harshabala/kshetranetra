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
      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="text-xl font-normal text-ink italic tracking-tighter leading-none">Strategic Impact Analysis</h3>
          <p className="text-[11px] text-body-mid mt-1 uppercase tracking-caption-mono-sm font-normal">Non-Kinetic Collateral Assessment</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-hostile font-normal animate-pulse">SITUATION: VOLATILE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {metrics.map((metric, i) => (
          <div key={i} className={`p-5 border bg-canvas-card space-y-4 hover:border-white/20 transition-all ${ metric.status === 'critical' ? 'border-hostile/30' : 'border-hairline' }`}>
            <div className="text-[11px] text-body-mid font-normal leading-tight h-8">{metric.label}</div>
            
            <div className="space-y-1">
              <div className={`text-2xl font-normal italic tracking-tighter ${ metric.status === 'critical' ? 'text-hostile' : metric.status === 'elevated' ? 'text-accent-sunset' : 'text-accent-breeze' }`}>
                {metric.value > 0 ? '+' : ''}{metric.value}{metric.unit}
              </div>
              <div className="h-0.5 w-full bg-white/5 overflow-hidden">
                <div 
                  className={`h-full ${ metric.status === 'critical' ? 'bg-hostile' : metric.status === 'elevated' ? 'bg-accent-sunset' : 'bg-accent-breeze' }`}
                  style={{ width: '60%' }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="p-6 border border-hairline bg-canvas space-y-4">
          <h4 className="text-xs font-normal text-ink mb-4 tracking-caption-mono-sm leading-none">Macro-Economic Feedback</h4>
          <div className="space-y-3">
            {[
              { label: 'Insurance Premiums (Maritime)', change: '+340%', status: 'critical' },
              { label: 'Global Semi-Conductor Lead Time', change: '18 Weeks', status: 'elevated' },
              { label: 'Strategic Grain Reserves', change: '-22%', status: 'critical' }
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center text-[11px]">
                <span className="text-body-mid uppercase font-normal tracking-tighter">{item.label}</span>
                <span className={`font-normal ${ item.status === 'critical' ? 'text-hostile' : 'text-accent-sunset' }`}>{item.change}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="p-6 border border-hostile/20 bg-hostile/5 space-y-4">
          <h4 className="text-xs font-normal text-hostile mb-4 tracking-caption-mono-sm leading-none">Humanitarian Drift</h4>
          <p className="text-[11px] text-hostile/70 leading-relaxed italic normal-case">
            Mass migration corridors are shifting toward the Mediterranean and Himalayan passes. NGO response capability is at 14% saturation due to active kinetic engagement near border nodes.
          </p>
          <div className="pt-2 border-t border-hostile/10">
            <span className="text-[11px] font-normal text-hostile/40 uppercase tracking-tighter">Priority Areas: SAHEL // EASTERN EUROPE // RED SEA</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ConflictImpactAnalysis;
