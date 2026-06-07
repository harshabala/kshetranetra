'use client';

import React, { useEffect, useState } from 'react';

type ConnectionState = 'connected' | 'disconnected' | 'checking';

export default function ConnectionStatus() {
  const [status, setStatus] = useState<ConnectionState>('checking');

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}/health`, {
          method: 'GET',
          signal: AbortSignal.timeout(3000),
        });
        if (response.ok) {
          setStatus('connected');
        } else {
          setStatus('disconnected');
        }
      } catch {
        setStatus('disconnected');
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 10000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'text-accent-breeze bg-accent-breeze/10 border-hairline/30';
      case 'disconnected':
        return 'text-hostile bg-hostile/10 border-hostile/30';
      case 'checking':
        return 'text-accent-sunset bg-canvas-soft border-hairline/30 animate-pulse';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'BACKEND ONLINE';
      case 'disconnected':
        return 'BACKEND OFFLINE';
      case 'checking':
        return 'VERIFYING CONNECTION...';
    }
  };

  return (
    <div className={`fixed top-4 right-4 px-4 py-2 border rounded-sm font-mono text-xs uppercase tracking-caption-mono-sm ${getStatusColor()} z-50 flex items-center gap-2`}>
      <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-accent-breeze' : status === 'disconnected' ? 'bg-hostile' : 'bg-accent-sunset'} ${status === 'checking' ? 'animate-pulse' : ''}`} />
      {getStatusText()}
    </div>
  );
}
