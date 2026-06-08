/**
 * Structured client-side logger.
 * - Writes to browser console with [HH:MM:SS.mmm][module] prefix.
 * - Ships ERROR level events to /api/client-logs so backend logs capture frontend crashes.
 * - Never throws — a broken logger must not break the app.
 */

import { opsLog } from './ops-log';

type Level = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  ts: string;
  level: Level;
  module: string;
  message: string;
  data?: unknown;
}

const isDev = process.env.NODE_ENV === 'development';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function emit(level: Level, module: string, message: string, data?: unknown): void {
  try {
    const ts = new Date().toISOString();
    const tag = `[${ts.slice(11, 23)}][${module}]`;

    // Console output
    if (level === 'error') {
      console.error(tag, message, data ?? '');
    } else if (level === 'warn') {
      console.warn(tag, message, data ?? '');
    } else if (isDev) {
      console.log(tag, message, data ?? '');
    }

    if (typeof window !== 'undefined' && level !== 'debug') {
      opsLog.ingestFromLogger(level, module, message, data);
    }

    // Ship error level to backend
    if (level === 'error' && typeof window !== 'undefined') {
      const entry: LogEntry = { ts, level, module, message, data };
      fetch(`${API_BASE}/api/client-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(entry),
        keepalive: true,
      }).catch(() => {}); // never throw from logger
    }
  } catch {
    // Absolute last resort — swallow everything
  }
}

export const log = {
  debug: (module: string, message: string, data?: unknown) => emit('debug', module, message, data),
  info:  (module: string, message: string, data?: unknown) => emit('info',  module, message, data),
  warn:  (module: string, message: string, data?: unknown) => emit('warn',  module, message, data),
  error: (module: string, message: string, data?: unknown) => emit('error', module, message, data),
};