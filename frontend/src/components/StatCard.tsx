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

export const StatCard: React.FC<Props> = ({ title, value, subtitle, trend, trendValue, icon, color }) => {
  return (
    <div
      className="relative border border-[rgba(55,68,100,0.40)] border-l-[3px] border-l-[#c9983a] bg-[#0e1220] px-4 py-4 hover:bg-[#111828] transition-colors group"
      style={{ minWidth: 160 }}
    >
      <div className="flex items-start gap-3">
        {icon && <span className="text-[18px] mt-0.5 opacity-70">{icon}</span>}
        <div className="flex-1 min-w-0">
          <div className="font-mono text-[8px] tracking-[0.28em] uppercase text-[#6a788c] mb-1.5">{title}</div>
          <div className={`font-serif italic text-[32px] font-semibold leading-none ${color || 'text-[#f0e6cc]'}`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            {subtitle && <span className="font-mono text-[8px] text-[#38435a] tracking-[0.10em]">{subtitle}</span>}
            {trend && (
              <span className={`font-mono text-[9px] font-bold flex items-center gap-0.5 ${
                trend === 'up' ? 'text-[#4a9e7a]' :
                trend === 'down' ? 'text-[#b84444]' : 'text-[#6a788c]'
              }`}>
                {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '◆'} {trendValue}
              </span>
            )}
          </div>
        </div>
      </div>
      {/* Amber top-shine */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9983a]/20 to-transparent" />
    </div>
  );
};
