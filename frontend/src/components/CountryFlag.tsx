'use client';

import React, { useMemo } from 'react';

interface CountryFlagProps {
  code: string;
  size?: 'sm' | 'md' | 'lg';
}

const ISO3_TO_ISO2: Record<string, string> = {
  'IND': 'IN',
  'CHN': 'CN',
  'USA': 'US',
  'RUS': 'RU',
  'PAK': 'PK',
  'ISR': 'IL',
  'GBR': 'GB',
  'FRA': 'FR',
  'PRK': 'KP',
  'IRN': 'IR',
};

export const CountryFlag: React.FC<CountryFlagProps> = ({ code, size = 'md' }) => {
  const getFlagEmoji = (iso3: string) => {
    const iso2 = ISO3_TO_ISO2[iso3.toUpperCase()];
    if (!iso2) return null;
    
    const base = 127397;
    return iso2.split('').map(c => String.fromCodePoint(c.charCodeAt(0) + base)).join('');
  };

  const emoji = useMemo(() => getFlagEmoji(code), [code]);

  const sizeClasses = {
    'sm': 'text-xl',
    'md': 'text-3xl',
    'lg': 'text-5xl',
  };

  if (!emoji) {
    return <span className={`font-mono font-bold text-cyan-500 ${sizeClasses[size]}`}>{code}</span>;
  }

  return (
    <span 
      className={`${sizeClasses[size]} drop-shadow-md`} 
      title={code}
      role="img" 
      aria-label={`${code} flag`}
    >
      {emoji}
    </span>
  );
};
