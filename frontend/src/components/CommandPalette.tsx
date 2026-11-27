'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, Eyebrow } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';

interface SearchItem {
  id: string;
  type: 'Page' | 'Country' | 'Equipment' | 'Scenario';
  title: string;
  description: string;
  icon: string;
  href?: string;
}

const SEARCH_DATA: SearchItem[] = [
  { id: 'p1', type: 'Page', title: 'War Room', description: 'Real-time theater management', icon: '⚔️', href: '/war-room' },
  { id: 'p2', type: 'Page', title: 'Intel Center', description: 'Signal and OSINT data', icon: '📡', href: '/intel' },
  { id: 'p3', type: 'Page', title: 'Wargames', description: 'Simulate scenario outcomes', icon: '🎲', href: '/wargames' },
  { id: 'p4', type: 'Page', title: 'Historical Precedents', description: 'Conflict history analysis', icon: '📚', href: '/history' },
  { id: 'p5', type: 'Page', title: 'Sanctions Tracker', description: 'Economic warfare monitoring', icon: '💸', href: '/sanctions' },
  { id: 'c1', type: 'Country', title: 'USA', description: 'United States of America', icon: '🇺🇸' },
  { id: 'c2', type: 'Country', title: 'CHN', description: "China (People's Republic)", icon: '🇨🇳' },
  { id: 'c3', type: 'Country', title: 'RUS', description: 'Russian Federation', icon: '🇷🇺' },
  { id: 'c4', type: 'Country', title: 'IND', description: 'Republic of India', icon: '🇮🇳' },
  { id: 'c5', type: 'Country', title: 'PRK', description: 'North Korea', icon: '🇰🇵' },
  { id: 'c6', type: 'Country', title: 'IRN', description: 'Islamic Republic of Iran', icon: '🇮🇷' },
  { id: 'c7', type: 'Country', title: 'UKR', description: 'Ukraine', icon: '🇺🇦' },
  { id: 'c8', type: 'Country', title: 'ISR', description: 'Israel', icon: '🇮🇱' },
  { id: 'c9', type: 'Country', title: 'GBR', description: 'United Kingdom', icon: '🇬🇧' },
  { id: 'c10', type: 'Country', title: 'FRA', description: 'France', icon: '🇫🇷' },
  { id: 'e1', type: 'Equipment', title: 'M1A2 Abrams', description: 'Main Battle Tank', icon: '🛡️' },
  { id: 'e2', type: 'Equipment', title: 'DF-21D', description: 'Anti-ship Ballistic Missile', icon: '🚀' },
  { id: 'e3', type: 'Equipment', title: 'Su-57 Felon', description: '5th Gen Stealth Fighter', icon: '✈️' },
  { id: 's1', type: 'Scenario', title: 'Taiwan Strait Crisis', description: 'Naval escalation simulation', icon: '🌊' },
  { id: 's2', type: 'Scenario', title: 'Arctic Sovereignty', description: 'Resource competition in Far North', icon: '❄️' },
];

const typeAccent: Record<SearchItem['type'], string> = {
  Page: 'text-accent-breeze',
  Country: 'text-accent-sunset-soft',
  Equipment: 'text-accent-twilight',
  Scenario: 'text-accent-breeze',
};

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    if (!query) return SEARCH_DATA.slice(0, 8);
    const lower = query.toLowerCase();
    return SEARCH_DATA.filter(
      (item) =>
        item.title.toLowerCase().includes(lower) ||
        item.description.toLowerCase().includes(lower) ||
        item.type.toLowerCase().includes(lower),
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
        setIsOpen((prev) => !prev);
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
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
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
      <div
        className="absolute inset-0 bg-canvas/80 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        aria-hidden
      />

      <Card padding="none" className="relative w-full max-w-xl overflow-hidden bg-canvas">
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <span className="text-body-mid" aria-hidden>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            ref={inputRef}
            type="text"
            aria-label="Search theaters, assets, or scenarios"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search theaters, assets, or scenarios..."
            className={`${knClasses.input} flex-1 border-0 bg-transparent px-0 py-2 focus:border-0`}
          />
          <Eyebrow className="hidden rounded-pill border border-hairline bg-canvas-soft px-2 py-1 text-caption-mono-sm text-body-mid sm:block">
            Esc
          </Eyebrow>
        </div>

        <div className="max-h-[350px] overflow-y-auto p-2">
          {filteredItems.length > 0 ? (
            <div className="flex flex-col gap-1">
              {filteredItems.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={() => {
                    if (item.href) window.location.href = item.href;
                    setIsOpen(false);
                  }}
                  className={[
                    'flex w-full items-center gap-4 rounded-sm px-3 py-2.5 text-left transition-colors',
                    index === selectedIndex
                      ? 'border border-hairline bg-canvas-soft'
                      : 'border border-transparent hover:bg-canvas-soft/60',
                  ].join(' ')}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-hairline bg-canvas-soft text-xl">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Eyebrow className={`text-caption-mono-sm ${typeAccent[item.type]}`}>
                        {item.type}
                      </Eyebrow>
                      <span className={`truncate text-body-sm ${index === selectedIndex ? 'text-ink' : 'text-body'}`}>
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-body-sm text-body-mid">{item.description}</p>
                  </div>
                  {index === selectedIndex && (
                    <Eyebrow className="text-caption-mono-sm text-accent-breeze">Select ↵</Eyebrow>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-body-sm text-body-mid">No matching records found.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-canvas-soft/40 px-4 py-3">
          <div className="flex gap-4">
            <Eyebrow className="flex items-center gap-1.5 text-caption-mono-sm text-body-mid">
              <span className="rounded-sm border border-hairline bg-canvas-soft px-1 py-0.5 text-body">↑↓</span>
              Navigate
            </Eyebrow>
            <Eyebrow className="flex items-center gap-1.5 text-caption-mono-sm text-body-mid">
              <span className="rounded-sm border border-hairline bg-canvas-soft px-1 py-0.5 text-body">Enter</span>
              Open
            </Eyebrow>
          </div>
          <Eyebrow className="text-caption-mono-sm text-body-mid">KshetraNetra v1.0</Eyebrow>
        </div>
      </Card>
    </div>
  );
}