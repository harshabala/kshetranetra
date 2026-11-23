'use client'

import React from 'react';
import Link from 'next/link';

interface Props { items: Array<{ label: string; href: string }>; }

export const Breadcrumbs: React.FC<Props> = ({ items }) => {
  return (
    <nav className="h-8 flex items-center gap-1.5 font-mono px-1">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <React.Fragment key={i}>
            {i > 0 && <span className="text-[11px] text-slate-700 select-none">›</span>}
            {isLast ? (
              <span className="text-[11px] font-normal text-accent-breeze">{item.label}</span>
            ) : (
              <Link href={item.href} className="text-[11px] text-body-mid hover:text-ink transition-colors">
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
