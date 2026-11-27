'use client';

import React from 'react';

export interface FilterSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
}

export function FilterSelect({
  label,
  className = '',
  children,
  ...props
}: FilterSelectProps) {
  return (
    <select
      aria-label={label}
      className={[
        'rounded-sm border border-hairline bg-canvas-card px-2.5 py-1.5 font-mono text-[11px] text-ink transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze cursor-pointer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </select>
  );
}
