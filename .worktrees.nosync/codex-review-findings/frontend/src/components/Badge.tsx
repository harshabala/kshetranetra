'use client';
import React from 'react';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  pulse?: boolean;
}

const VARIANTS = {
  default: 'bg-[#00e5ff]/10 text-[#00e5ff] border-[#00e5ff]/30',
  success: 'bg-[#00ff41]/10 text-[#00ff41] border-[#00ff41]/30',
  warning: 'bg-[#ffbf00]/10 text-[#ffbf00] border-[#ffbf00]/30',
  danger: 'bg-[#ff0040]/10 text-[#ff0040] border-[#ff0040]/30',
  info: 'bg-[#7c3aed]/10 text-[#7c3aed] border-[#7c3aed]/30',
  neutral: 'bg-gray-500/10 text-gray-500 border-gray-500/30',
};

export default function Badge({ 
  label, 
  variant = 'default', 
  size = 'sm', 
  pulse = false 
}: BadgeProps) {
  return (
    <span className={`
      inline-flex items-center rounded-full border px-2 py-0.5 font-mono font-bold uppercase tracking-widest
      ${VARIANTS[variant]}
      ${size === 'sm' ? 'text-[8px]' : 'text-[10px]'}
      ${pulse ? 'animate-pulse' : ''}
    `}>
      {label}
    </span>
  );
}
