'use client'

import React from 'react';

interface Tab { key: string; label: string; icon?: string; badge?: number; }
interface Props { tabs: Tab[]; activeTab: string; onChange: (key: string) => void; }

export const TabNavigation: React.FC<Props> = ({ tabs, activeTab, onChange }) => {
  return (
    <div className="w-full border-b border-slate-800 font-mono">
      <div className="flex items-center gap-0">
        {tabs.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <button key={tab.key} onClick={() => onChange(tab.key)}
              className={`relative px-4 py-2.5 text-[9px] font-black uppercase tracking-wider transition-all ${
                isActive ? 'text-cyan-400' : 'text-slate-600 hover:text-slate-300'
              }`}>
              <div className="flex items-center gap-1.5">
                {tab.icon && <span className="text-xs">{tab.icon}</span>}
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`text-[6px] px-1.5 py-0.5 rounded-full font-black ${
                    isActive ? 'bg-cyan-900 text-cyan-300' : 'bg-slate-800 text-slate-500'
                  }`}>{tab.badge}</span>
                )}
              </div>
              {/* Underline */}
              <div className={`absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 ${
                isActive ? 'bg-cyan-500' : 'bg-transparent'
              }`} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
