'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface SearchItem {
  id: string;
  type: 'Page' | 'Country' | 'Equipment' | 'Scenario';
  title: string;
  description: string;
  icon: string;
  href?: string;
}

const SEARCH_DATA: SearchItem[] = [
  // Pages
  { id: 'p1', type: 'Page', title: 'War Room', description: 'Real-time theater management', icon: '⚔️', href: '/war-room' },
  { id: 'p2', type: 'Page', title: 'Intel Center', description: 'Signal and OSINT data', icon: '📡', href: '/intel' },
  { id: 'p3', type: 'Page', title: 'Wargames', description: 'Simulate scenario outcomes', icon: '🎲', href: '/wargames' },
  { id: 'p4', type: 'Page', title: 'Historical Precedents', description: 'Conflict history analysis', icon: '📚', href: '/history' },
  { id: 'p5', type: 'Page', title: 'Sanctions Tracker', description: 'Economic warfare monitoring', icon: '💸', href: '/sanctions' },
  
  // Countries
  { id: 'c1', type: 'Country', title: 'USA', description: 'United States of America', icon: '🇺🇸' },
  { id: 'c2', type: 'Country', title: 'CHN', description: 'China (People\'s Republic)', icon: '🇨🇳' },
  { id: 'c3', type: 'Country', title: 'RUS', description: 'Russian Federation', icon: '🇷🇺' },
  { id: 'c4', type: 'Country', title: 'IND', description: 'Republic of India', icon: '🇮🇳' },
  { id: 'c5', type: 'Country', title: 'PRK', description: 'North Korea', icon: '🇰🇵' },
  { id: 'c6', type: 'Country', title: 'IRN', description: 'Islamic Republic of Iran', icon: '🇮🇷' },
  { id: 'c7', type: 'Country', title: 'UKR', description: 'Ukraine', icon: '🇺🇦' },
  { id: 'c8', type: 'Country', title: 'ISR', description: 'Israel', icon: '🇮🇱' },
  { id: 'c9', type: 'Country', title: 'GBR', description: 'United Kingdom', icon: '🇬🇧' },
  { id: 'c10', type: 'Country', title: 'FRA', description: 'France', icon: '🇫🇷' },
  
  // Equipment
  { id: 'e1', type: 'Equipment', title: 'M1A2 Abrams', description: 'Main Battle Tank', icon: '🛡️' },
  { id: 'e2', type: 'Equipment', title: 'DF-21D', description: 'Anti-ship Ballistic Missile', icon: '🚀' },
  { id: 'e3', type: 'Equipment', title: 'Su-57 Felon', description: '5th Gen Stealth Fighter', icon: '✈️' },
  
  // Scenarios
  { id: 's1', type: 'Scenario', title: 'Taiwan Strait Crisis', description: 'Naval escalation simulation', icon: '🌊' },
  { id: 's2', type: 'Scenario', title: 'Arctic Sovereignty', description: 'Resource competition in Far North', icon: '❄️' }
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    if (!query) return SEARCH_DATA.slice(0, 8); // Show recent/popular if empty
    return SEARCH_DATA.filter(item => 
      item.title.toLowerCase().includes(query.toLowerCase()) || 
      item.description.toLowerCase().includes(query.toLowerCase()) ||
      item.type.toLowerCase().includes(query.toLowerCase())
    );
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filteredItems[selectedIndex];
      if (selected?.href) {
        window.location.href = selected.href;
      }
      setIsOpen(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => setIsOpen(false)}
      />

      {/* Modal Container */}
      <div 
        className="relative w-full max-w-xl bg-slate-900/90 border border-slate-700/50 rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden animate-in fade-in zoom-in duration-200"
      >
        <div className="flex items-center px-4 py-3 border-b border-slate-800">
          <span className="text-slate-500 mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search theaters, assets, or scenarios..."
            className="flex-1 bg-transparent border-none outline-none text-slate-100 font-mono text-sm uppercase placeholder:text-slate-600"
          />
          <div className="px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-[10px] text-slate-400 font-bold uppercase tracking-tighter">
            ESC to close
          </div>
        </div>

        <div className="max-h-[350px] overflow-y-auto custom-scrollbar p-2">
          {filteredItems.length > 0 ? (
            <div className="flex flex-col gap-1">
              {/* Grouping results logic could be added here, currently just a list */}
              {filteredItems.map((item, index) => (
                <div
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => {
                    if (item.href) window.location.href = item.href;
                    setIsOpen(false);
                  }}
                  className={`flex items-center gap-4 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 ${index === selectedIndex ? 'bg-cyan-500/10 border-l-4 border-l-cyan-500 pl-2 shadow-inner' : 'hover:bg-slate-800/50'}`}
                >
                  <div className="flex-shrink-0 text-xl w-8 h-8 flex items-center justify-center bg-slate-800 rounded border border-slate-700">
                    {item.icon}
                  </div>
                  <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 rounded-sm ${item.type === 'Page' ? 'bg-blue-900/40 text-blue-400' : item.type === 'Country' ? 'bg-amber-900/40 text-amber-400' : item.type === 'Equipment' ? 'bg-purple-900/40 text-purple-400' : 'bg-green-900/40 text-green-400'}`}>
                        {item.type}
                      </span>
                      <h4 className={`text-sm font-bold truncate ${index === selectedIndex ? 'text-white' : 'text-slate-300'}`}>
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.description}</p>
                  </div>
                  {index === selectedIndex && (
                    <span className="text-[10px] text-cyan-500 font-black animate-pulse">
                      SELECT ↵
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-slate-500 text-sm italic">No matching records found in central intelligence.</p>
            </div>
          )}
        </div>

        {/* Command Helper Footer */}
        <div className="px-4 py-3 bg-slate-950/50 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-600 font-bold uppercase tracking-widest">
           <div className="flex gap-4">
             <span className="flex items-center gap-1.5"><span className="px-1 py-0.5 bg-slate-800 rounded text-slate-400">↑↓</span> NAVIGATE</span>
             <span className="flex items-center gap-1.5"><span className="px-1 py-0.5 bg-slate-800 rounded text-slate-400">ENTER</span> OPEN</span>
           </div>
           <span className="text-cyan-900/40">KSHETRANETRA OS v1.0</span>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
}

// Memory-memoized filtered items to prevent unnecessary re-renders
function useMemo<T>(factory: () => T, deps: any[]): T {
  const [val, setVal] = useState<T>(factory);
  useEffect(() => {
    setVal(factory());
  }, deps);
  return val;
}
