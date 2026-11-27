'use client'

import React, { useState, useRef, useEffect } from 'react';

interface Props {
  data: any;
  filename: string;
  formats: ('json' | 'csv' | 'txt')[];
}

const flattenForCSV = (data: any): string => {
  if (Array.isArray(data)) {
    if (data.length === 0) return '';
    const keys = Object.keys(data[0]);
    const header = keys.join(',');
    const rows = data.map(item =>
      keys.map(k => {
        const v = item[k];
        const s = typeof v === 'object' ? JSON.stringify(v) : String(v ?? '');
        return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(',')
    );
    return [header, ...rows].join('\n');
  }
  const keys = Object.keys(data);
  return keys.map(k => `${k},${JSON.stringify(data[k])}`).join('\n');
};

const formatAsTxt = (data: any): string => {
  return JSON.stringify(data, null, 2)
    .replace(/[{}\[\]"]/g, '')
    .replace(/,$/gm, '')
    .trim();
};

export const DataExporter: React.FC<Props> = ({ data, filename, formats }) => {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const download = (content: string, ext: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
  };

  const handleExport = (format: string) => {
    switch (format) {
      case 'json':
        download(JSON.stringify(data, null, 2), 'json', 'application/json');
        break;
      case 'csv':
        download(flattenForCSV(data), 'csv', 'text/csv');
        break;
      case 'txt':
        download(formatAsTxt(data), 'txt', 'text/plain');
        break;
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setToast(true);
    setTimeout(() => setToast(false), 2000);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative inline-block font-mono">
      <button onClick={() => setOpen(!open)}
        className="px-3 py-1.5 text-[11px] font-normal uppercase border border-hairline text-body rounded hover:text-ink hover:border-slate-500 transition-all flex items-center gap-1.5">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
        Export ▼
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 bg-canvas border border-hairline z-50 min-w-[120px]">
          {formats.map(f => (
            <button key={f} onClick={() => handleExport(f)}
              className="w-full text-left px-3 py-1.5 text-[11px] text-body hover:text-ink hover:bg-slate-800 transition-colors uppercase font-normal">
              {f === 'json' ? '{ } JSON' : f === 'csv' ? 'CSV' : 'TXT'}
            </button>
          ))}
          <div className="border-t border-hairline" />
          <button onClick={copyToClipboard}
            className="w-full text-left px-3 py-1.5 text-[11px] text-accent-breeze hover:text-accent-breeze hover:bg-slate-800 transition-colors font-normal">
            Copy to Clipboard
          </button>
        </div>
      )}

      {toast && (
        <div className="absolute right-0 top-full mt-1 px-3 py-1.5 bg-green-900/50 border border-green-700 rounded text-[11px] text-accent-breeze font-normal whitespace-nowrap z-50">
          ✓ COPIED TO CLIPBOARD
        </div>
      )}
    </div>
  );
};
