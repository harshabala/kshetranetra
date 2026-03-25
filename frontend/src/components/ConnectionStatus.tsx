'use client';

import React, { useEffect, useState, useCallback } from 'react';

type Status = 'connected' | 'disconnected' | 'checking';

export default function ConnectionStatus() {
  const [status, setStatus] = useState<Status>('checking');
  const [latency, setLatency] = useState<number | null>(null);
  const [lastCheck, setLastCheck] = useState<string>('--:--:--');

  const checkConnection = useCallback(async () => {
    setStatus('checking');
    const start = Date.now();
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/admin/health`,
        { cache: 'no-store', signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        setStatus('connected');
        setLatency(Date.now() - start);
      } else {
        setStatus('disconnected');
        setLatency(null);
      }
    } catch {
      setStatus('disconnected');
      setLatency(null);
    }
    setLastCheck(new Date().toLocaleTimeString('en-US', { hour12: false }));
  }, []);

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, [checkConnection]);

  const statusConfig = {
    connected: { color: '#00ff41', label: 'ONLINE', dotClass: 'bg-[#00ff41]' },
    disconnected: { color: '#ff0040', label: 'OFFLINE', dotClass: 'bg-[#ff0040]' },
    checking: { color: '#ffbf00', label: 'SYNC', dotClass: 'bg-[#ffbf00] animate-pulse' },
  };

  const cfg = statusConfig[status];

  return (
    <div
      className="flex items-center gap-2 px-2.5 py-1.5 bg-black/40 border border-white/5 rounded font-mono cursor-pointer hover:border-white/10 transition-colors"
      onClick={checkConnection}
      title={`Last check: ${lastCheck}${latency ? ` • ${latency}ms` : ''}\nClick to refresh`}
    >
      <div className="relative">
        <div className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
        {status === 'connected' && (
          <div className="absolute inset-0 w-2 h-2 rounded-full bg-[#00ff41] animate-ping opacity-30" />
        )}
      </div>
      <span className="text-[9px] tracking-widest uppercase" style={{ color: cfg.color }}>
        {cfg.label}
      </span>
      {latency !== null && <span className="text-[8px] text-white/20">{latency}ms</span>}
    </div>
  );
}
