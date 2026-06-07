'use client';

import React from 'react';
import { knClasses } from '@/lib/design-tokens';

export interface EyebrowProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Eyebrow({ className = '', children, ...props }: EyebrowProps) {
  return (
    <div className={[knClasses.eyebrow, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
}