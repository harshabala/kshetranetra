'use client';
import React from 'react';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  pulse?: boolean;
}

const VARIANTS = {
  default: 'bg-accent-breeze/10 text-accent-breeze border-hairline/30',
  success: 'bg-accent-breeze/10 text-accent-breeze border-hairline/30',
  warning: 'bg-canvas-soft text-accent-sunset border-hairline/30',
  danger: 'bg-hostile/10 text-hostile border-hostile/30',
  info: 'bg-accent-dusk/10 text-accent-dusk border-hairline',
  neutral: 'bg-canvas-mid/10 text-body-mid border-hairline/30',
};

export default function Badge({ 
  label, 
  variant = 'default', 
  size = 'sm', 
  pulse = false 
}: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono font-normal uppercase tracking-caption-mono-sm ${VARIANTS[variant]} ${size === 'sm' ? 'text-[11px]' : 'text-[11px]'} ${pulse ? 'animate-pulse' : ''}`}>
      {label}
    </span>
  );
}
