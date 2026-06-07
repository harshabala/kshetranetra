'use client'

import React from 'react';
import { Card } from '@/components/ui';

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
    <Card
      padding="none"
      className="px-4 py-4 transition-colors group"
      style={{ minWidth: 160 }}
    >
      <div className="flex items-start gap-3">
        {icon && <span className="text-lg mt-0.5 opacity-70">{icon}</span>}
        <div className="flex-1 min-w-0">
          <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid mb-1.5">
            {title}
          </div>
          <div className={`font-sans text-display-sm font-normal tracking-display-sm ${color || 'text-ink'}`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            {subtitle && (
              <span className="font-mono text-caption-mono-sm text-body-mid">{subtitle}</span>
            )}
            {trend && (
              <span className={`font-mono text-caption-mono-sm flex items-center gap-0.5 ${ trend === 'up' ? 'text-accent-breeze' : trend === 'down' ? 'text-hostile' : 'text-body-mid' }`}>
                {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '◆'} {trendValue}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};