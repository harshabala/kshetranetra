'use client'

import React, { useState, useRef, useEffect } from 'react';

interface FilterDef {
  key: string; label: string;
  type: 'select' | 'multiselect' | 'range' | 'search';
  options?: Array<{ value: string; label: string }>;
  min?: number; max?: number;
}

interface Props {
  filters: FilterDef[];
  onFilterChange: (filters: Record<string, any>) => void;
}

export const FilterBar: React.FC<Props> = ({ filters, onFilterChange }) => {
  const [values, setValues] = useState<Record<string, any>>({});
  const [openMulti, setOpenMulti] = useState<string | null>(null);
  const multiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (multiRef.current && !multiRef.current.contains(e.target as Node)) setOpenMulti(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const update = (key: string, val: any) => {
    const next = { ...values, [key]: val };
    setValues(next);
    onFilterChange(next);
  };

  const toggleMulti = (key: string, val: string) => {
    const curr: string[] = values[key] || [];
    const next = curr.includes(val) ? curr.filter(v => v !== val) : [...curr, val];
    update(key, next);
  };

  const clearAll = () => {
    setValues({});
    onFilterChange({});
  };

  const activeCount = Object.values(values).filter(v =>
    v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)
  ).length;

  return (
    <div className="flex items-center gap-2 flex-wrap p-2 bg-[#0A0A0F] border border-slate-800 rounded-lg font-mono">
      <span className="text-[7px] text-slate-600 font-black uppercase tracking-widest shrink-0">Filters</span>

      {filters.map(f => {
        switch (f.type) {
          case 'select':
            return (
              <select key={f.key} value={values[f.key] || ''}
                onChange={e => update(f.key, e.target.value)}
                className="bg-slate-950 border border-slate-800 text-[8px] text-white px-2 py-1 rounded">
                <option value="">{f.label}</option>
                {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            );

          case 'multiselect':
            return (
              <div key={f.key} className="relative" ref={openMulti === f.key ? multiRef : undefined}>
                <button onClick={() => setOpenMulti(openMulti === f.key ? null : f.key)}
                  className="bg-slate-950 border border-slate-800 text-[8px] text-white px-2 py-1 rounded flex items-center gap-1">
                  {f.label}
                  {(values[f.key]?.length || 0) > 0 && (
                    <span className="text-[6px] bg-cyan-900 text-cyan-300 px-1 rounded-full">{values[f.key].length}</span>
                  )}
                  <span className="text-slate-600 text-[7px]">▼</span>
                </button>
                {openMulti === f.key && (
                  <div className="absolute top-full mt-1 left-0 bg-[#0A0A0F] border border-slate-800 rounded shadow-xl z-50 p-1 min-w-[120px]">
                    {f.options?.map(o => (
                      <label key={o.value} className="flex items-center gap-1.5 px-2 py-1 text-[8px] text-slate-400 hover:text-white cursor-pointer">
                        <input type="checkbox" checked={(values[f.key] || []).includes(o.value)}
                          onChange={() => toggleMulti(f.key, o.value)} className="accent-cyan-500 w-3 h-3" />
                        {o.label}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );

          case 'range':
            return (
              <div key={f.key} className="flex items-center gap-1">
                <input type="number" placeholder={`Min`} min={f.min} max={f.max}
                  value={values[`${f.key}_min`] || ''}
                  onChange={e => update(`${f.key}_min`, e.target.value ? +e.target.value : undefined)}
                  className="bg-slate-950 border border-slate-800 text-[8px] text-white px-2 py-1 rounded w-16" />
                <span className="text-[8px] text-slate-700">—</span>
                <input type="number" placeholder={`Max`} min={f.min} max={f.max}
                  value={values[`${f.key}_max`] || ''}
                  onChange={e => update(`${f.key}_max`, e.target.value ? +e.target.value : undefined)}
                  className="bg-slate-950 border border-slate-800 text-[8px] text-white px-2 py-1 rounded w-16" />
              </div>
            );

          case 'search':
            return (
              <div key={f.key} className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-700 text-[8px]">🔍</span>
                <input type="text" placeholder={f.label}
                  value={values[f.key] || ''}
                  onChange={e => update(f.key, e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-[8px] text-white pl-6 pr-2 py-1 rounded w-36" />
              </div>
            );

          default: return null;
        }
      })}

      {activeCount > 0 && (
        <button onClick={clearAll}
          className="text-[7px] font-black text-red-400 hover:text-red-300 uppercase flex items-center gap-1">
          ✕ Clear All
          <span className="text-[6px] bg-red-900 text-red-300 px-1 rounded-full">{activeCount}</span>
        </button>
      )}
    </div>
  );
};
