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
            {i > 0 && <span className="text-[9px] text-slate-700 select-none">›</span>}
            {isLast ? (
              <span className="text-[9px] font-bold text-cyan-400">{item.label}</span>
            ) : (
              <Link href={item.href} className="text-[9px] text-slate-500 hover:text-white transition-colors">
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
