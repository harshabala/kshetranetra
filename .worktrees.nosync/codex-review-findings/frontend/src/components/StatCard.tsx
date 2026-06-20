'use client'

import React from 'react';

interface Props {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  icon?: string;
  color?: string;
}

const TREND_STYLES = {
  up: { arrow: '↑', color: 'text-green-400' },
  down: { arrow: '↓', color: 'text-red-400' },
  stable: { arrow: '→', color: 'text-slate-500' },
};

export const StatCard: React.FC<Props> = ({ title, value, subtitle, trend, trendValue, icon, color }) => {
  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg p-4 font-mono hover:border-slate-700 transition-all group"
      style={{ minWidth: 160 }}>
      <div className="flex items-start gap-3">
        {icon && <span className="text-xl mt-0.5">{icon}</span>}
        <div className="flex-1 min-w-0">
          <span className="text-[7px] font-black text-slate-600 uppercase tracking-widest block mb-1">{title}</span>
          <span className={`text-xl font-black block ${color || 'text-white'}`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
          <div className="flex items-center gap-2 mt-1">
            {subtitle && <span className="text-[8px] text-slate-500">{subtitle}</span>}
            {trend && (
              <span className={`text-[8px] font-bold ${TREND_STYLES[trend].color} flex items-center gap-0.5`}>
                {TREND_STYLES[trend].arrow} {trendValue}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
