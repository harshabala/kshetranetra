'use client';

import React from 'react';
import { Eyebrow } from './Eyebrow';

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  className?: string;
  eyebrowClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  className = '',
  eyebrowClassName = 'mb-3',
  titleClassName = 'font-sans text-display-sm font-normal tracking-display-sm text-ink',
  subtitleClassName = 'font-sans text-body-sm text-body-mid mt-3',
}: SectionHeaderProps) {
  return (
    <div className={className}>
      {eyebrow && <Eyebrow className={eyebrowClassName}>{eyebrow}</Eyebrow>}
      <h1 className={titleClassName}>{title}</h1>
      {subtitle && <p className={subtitleClassName}>{subtitle}</p>}
    </div>
  );
}