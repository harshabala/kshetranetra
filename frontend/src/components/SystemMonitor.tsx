'use client'

import React, { useState, useEffect } from 'react';

const ENDPOINTS = [
  { name: '/api/scenarios', method: 'GET' },
  { name: '/api/countries', method: 'GET' },
  { name: '/api/sanctions', method: 'GET' },
  { name: '/api/history', method: 'GET' },
  { name: '/api/simulation', method: 'POST' },
  { name: '/api/terrain', method: 'GET' },
  { name: '/api/inventory', method: 'GET' },
  { name: '/api/events', method: 'WS' },
];

export const SystemMonitor: React.FC = () => {
  const [uptime, setUptime] = useState(0);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setUptime(u => u + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setLastRefresh(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const formatUptime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="w-[280px] bg-canvas border border-hairline rounded-sm overflow-hidden font-mono">
      <div className="p-3 bg-canvas-soft border-b border-hairline flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-accent-breeze animate-pulse" />
        <span className="text-[11px] font-normal text-ink uppercase tracking-caption-mono-sm">System Monitor</span>
      </div>

      <div className="p-3 space-y-3">
        {/* API Status */}
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-1.5">API Endpoints</span>
          <div className="space-y-1">
            {ENDPOINTS.map((ep, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px]">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-breeze" />
                <span className="text-body-mid flex-1">{ep.name}</span>
                <span className="text-[11px] text-slate-700">{ep.method}</span>
                <span className="text-accent-breeze text-[11px] font-normal">ONLINE</span>
              </div>
            ))}
          </div>
        </div>

        {/* Memory */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-body-mid font-normal uppercase">Memory Usage</span>
            <span className="text-ink font-normal">45%</span>
          </div>
          <div className="h-1.5 bg-canvas-card rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: '45%' }} />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 bg-canvas-soft border border-hairline rounded text-center">
            <span className="text-sm font-normal text-ink">3</span>
            <span className="text-[11px] text-body-mid font-normal uppercase block">WebSocket Conn</span>
          </div>
          <div className="p-2 bg-canvas-soft border border-hairline rounded text-center">
            <span className="text-sm font-normal text-accent-breeze tabular-nums">{formatUptime(uptime)}</span>
            <span className="text-[11px] text-body-mid font-normal uppercase block">Uptime</span>
          </div>
        </div>

        {/* Last Refresh */}
        <div className="flex justify-between text-[11px]">
          <span className="text-body-mid">Last Data Refresh</span>
          <span className="text-body">{lastRefresh.toLocaleTimeString()}</span>
        </div>

        {/* Version Info */}
        <div className="p-2 bg-canvas-card/20 border border-hairline rounded space-y-0.5">
          <div className="flex justify-between text-[11px]">
            <span className="text-body-mid">Version</span>
            <span className="text-ink font-normal">v0.9.0-alpha</span>
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-body-mid">Stack</span>
            <span className="text-body">Next.js 14 + FastAPI + PostgreSQL</span>
          </div>
        </div>

        <button className="w-full py-1.5 text-[11px] font-normal uppercase border border-hairline text-body-mid rounded hover:text-ink hover:border-slate-500 transition-all inline-flex items-center justify-center gap-1.5">
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" strokeLinecap="round" /></svg>
          Run Diagnostics
        </button>
      </div>
    </div>
  );
};
