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
        className="px-3 py-1.5 text-[8px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:text-white hover:border-slate-500 transition-all flex items-center gap-1">
        📤 Export ▼
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 bg-[#0A0A0F] border border-slate-800 rounded shadow-xl z-50 min-w-[120px]">
          {formats.map(f => (
            <button key={f} onClick={() => handleExport(f)}
              className="w-full text-left px-3 py-1.5 text-[8px] text-slate-400 hover:text-white hover:bg-slate-800 transition-colors uppercase font-bold">
              {f === 'json' ? '{ } JSON' : f === 'csv' ? '📊 CSV' : '📝 TXT'}
            </button>
          ))}
          <div className="border-t border-slate-800" />
          <button onClick={copyToClipboard}
            className="w-full text-left px-3 py-1.5 text-[8px] text-cyan-500 hover:text-cyan-300 hover:bg-slate-800 transition-colors font-bold">
            📋 Copy to Clipboard
          </button>
        </div>
      )}

      {toast && (
        <div className="absolute right-0 top-full mt-1 px-3 py-1.5 bg-green-900/50 border border-green-700 rounded text-[8px] text-green-400 font-bold whitespace-nowrap z-50">
          ✓ COPIED TO CLIPBOARD
        </div>
      )}
    </div>
  );
};
