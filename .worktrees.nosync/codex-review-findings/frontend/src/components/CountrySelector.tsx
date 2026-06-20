'use client';
import React, { useState } from 'react';

const COUNTRIES = [
  { code: 'USA', name: 'United States', flag: '🇺🇸' },
  { code: 'CHN', name: 'China', flag: '🇨🇳' },
  { code: 'RUS', name: 'Russia', flag: '🇷🇺' },
  { code: 'IND', name: 'India', flag: '🇮🇳' },
  { code: 'PAK', name: 'Pakistan', flag: '🇵🇰' },
  { code: 'ISR', name: 'Israel', flag: '🇮🇱' },
  { code: 'GBR', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'FRA', name: 'France', flag: '🇫🇷' },
  { code: 'JPN', name: 'Japan', flag: '🇯🇵' },
  { code: 'KOR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'TUR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'IRN', name: 'Iran', flag: '🇮🇷' },
  { code: 'PRK', name: 'North Korea', flag: '🇰🇵' },
  { code: 'AUS', name: 'Australia', flag: '🇦🇺' },
  { code: 'DEU', name: 'Germany', flag: '🇩🇪' },
  { code: 'EGY', name: 'Egypt', flag: '🇪🇬' },
  { code: 'SAU', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'BRA', name: 'Brazil', flag: '🇧🇷' },
  { code: 'IDN', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'TWN', name: 'Taiwan', flag: '🇹🇼' },
  { code: 'UKR', name: 'Ukraine', flag: '🇺🇦' },
  { code: 'VNM', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'THA', name: 'Thailand', flag: '🇹🇭' },
  { code: 'POL', name: 'Poland', flag: '🇵🇱' },
  { code: 'SWE', name: 'Sweden', flag: '🇸🇪' },
];

interface CountrySelectorProps {
  selected: string | string[];
  onChange: (code: string | string[]) => void;
  multiple?: boolean;
  label?: string;
}

export default function CountrySelector({ 
  selected, 
  onChange, 
  multiple = false, 
  label = "SELECT THEATER" 
}: CountrySelectorProps) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredCountries = COUNTRIES.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.code.toLowerCase().includes(search.toLowerCase())
  );

  const isSelected = (code: string) => {
    if (Array.isArray(selected)) return selected.includes(code);
    return selected === code;
  };

  const handleToggle = (code: string) => {
    if (multiple) {
      const current = Array.isArray(selected) ? selected : [selected as string];
      if (current.includes(code)) {
        onChange(current.filter(c => c !== code));
      } else {
        onChange([...current, code]);
      }
    } else {
      onChange(code);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative font-mono uppercase">
      {label && <div className="text-[10px] text-gray-500 font-bold mb-1.5 ml-1">{label}</div>}
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-[#111] border border-white/20 text-gray-300 px-3 py-2 text-xs flex justify-between items-center hover:bg-[#1a1a1a] transition-colors"
      >
        <span>
          {multiple 
            ? `${Array.isArray(selected) ? selected.length : (selected ? 1 : 0)} ACTORS SELECTED`
            : (selected ? COUNTRIES.find(c => c.code === selected)?.name : "SELECT COUNTRY")
          }
        </span>
        <span className="text-[#00ff41]">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-[#111] border border-[#00ff41]/30 shadow-2xl p-2 rounded">
          <input
            type="text"
            placeholder="FILTER NODES..."
            className="w-full bg-black/40 border border-white/10 px-2 py-1.5 text-[10px] text-[#00ff41] focus:outline-none mb-2"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          <div className="max-h-60 overflow-y-auto space-y-1 scrollbar-thin scrollbar-thumb-white/10">
            {filteredCountries.map((c) => (
              <div
                key={c.code}
                onClick={() => handleToggle(c.code)}
                className={`flex items-center gap-3 px-2 py-1.5 text-[10px] cursor-pointer hover:bg-white/5 transition-colors ${
                  isSelected(c.code) ? 'text-[#00ff41] bg-[#00ff41]/5' : 'text-gray-400'
                }`}
              >
                <span className="text-xs">{c.flag}</span>
                <span className="flex-1">{c.name}</span>
                <span className="opacity-40">{c.code}</span>
                {isSelected(c.code) && <span className="text-[8px]">✓</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
