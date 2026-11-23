'use client'

import React from 'react';

interface Tab { key: string; label: string; icon?: string; badge?: number; }
interface Props { tabs: Tab[]; activeTab: string; onChange: (key: string) => void; }

export const TabNavigation: React.FC<Props> = ({ tabs, activeTab, onChange }) => {
  return (
    <div className="w-full border-b border-hairline font-mono">
      <div className="flex items-center gap-0">
        {tabs.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <button key={tab.key} onClick={() => onChange(tab.key)}
              className={`relative px-4 py-2.5 text-[11px] font-normal uppercase tracking-wider transition-all ${ isActive ? 'text-accent-breeze' : 'text-body-mid hover:text-body' }`}>
              <div className="flex items-center gap-1.5">
                {tab.icon && <span className="text-xs">{tab.icon}</span>}
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`text-[11px] px-1.5 py-0.5 font-normal ${ isActive ? 'bg-canvas-soft text-accent-breeze' : 'bg-slate-800 text-body-mid' }`}>{tab.badge}</span>
                )}
              </div>
              {/* Underline */}
              <div className={`absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 ${ isActive ? 'bg-accent-breeze' : 'bg-transparent' }`} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
