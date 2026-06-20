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
    <div className="w-[280px] bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono">
      <div className="p-3 bg-slate-900/50 border-b border-slate-800 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-[9px] font-black text-white uppercase tracking-widest">System Monitor</span>
      </div>

      <div className="p-3 space-y-3">
        {/* API Status */}
        <div>
          <span className="text-[7px] text-slate-600 font-black uppercase tracking-widest block mb-1.5">API Endpoints</span>
          <div className="space-y-1">
            {ENDPOINTS.map((ep, i) => (
              <div key={i} className="flex items-center gap-2 text-[8px]">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span className="text-slate-500 flex-1">{ep.name}</span>
                <span className="text-[6px] text-slate-700">{ep.method}</span>
                <span className="text-green-500 text-[7px] font-bold">ONLINE</span>
              </div>
            ))}
          </div>
        </div>

        {/* Memory */}
        <div>
          <div className="flex justify-between text-[7px] mb-1">
            <span className="text-slate-600 font-black uppercase">Memory Usage</span>
            <span className="text-white font-bold">45%</span>
          </div>
          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: '45%' }} />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 bg-slate-900/30 border border-slate-800 rounded text-center">
            <span className="text-sm font-black text-white">3</span>
            <span className="text-[6px] text-slate-600 font-bold uppercase block">WebSocket Conn</span>
          </div>
          <div className="p-2 bg-slate-900/30 border border-slate-800 rounded text-center">
            <span className="text-sm font-black text-cyan-400 tabular-nums">{formatUptime(uptime)}</span>
            <span className="text-[6px] text-slate-600 font-bold uppercase block">Uptime</span>
          </div>
        </div>

        {/* Last Refresh */}
        <div className="flex justify-between text-[8px]">
          <span className="text-slate-600">Last Data Refresh</span>
          <span className="text-slate-400">{lastRefresh.toLocaleTimeString()}</span>
        </div>

        {/* Version Info */}
        <div className="p-2 bg-slate-900/20 border border-slate-800 rounded space-y-0.5">
          <div className="flex justify-between text-[7px]">
            <span className="text-slate-600">Version</span>
            <span className="text-white font-bold">v0.9.0-alpha</span>
          </div>
          <div className="flex justify-between text-[7px]">
            <span className="text-slate-600">Stack</span>
            <span className="text-slate-400">Next.js 14 + FastAPI + PostgreSQL</span>
          </div>
        </div>

        <button className="w-full py-1.5 text-[8px] font-black uppercase border border-slate-700 text-slate-500 rounded hover:text-white hover:border-slate-500 transition-all">
          🔍 Run Diagnostics
        </button>
      </div>
    </div>
  );
};
