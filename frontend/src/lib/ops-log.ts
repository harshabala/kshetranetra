/**
 * Operations Log — client-side SITREP trace for user actions, API calls, and errors.
 * Persisted in localStorage so you can screenshot or copy entries for debugging.
 */

export type OpsLogLevel = 'info' | 'warn' | 'error' | 'success';

export type OpsLogCategory =
  | 'nav'
  | 'auth'
  | 'api'
  | 'wargame'
  | 'settings'
  | 'system'
  | 'ui';

export interface OpsLogEntry {
  id: string;
  ts: string;
  level: OpsLogLevel;
  category: OpsLogCategory;
  action: string;
  message: string;
  detail?: Record<string, unknown>;
  path?: string;
}

export type OpsLogInput = {
  level?: OpsLogLevel;
  category: OpsLogCategory;
  action: string;
  message: string;
  detail?: Record<string, unknown>;
  path?: string;
};

const STORAGE_KEY = 'kshetranetra_ops_log';
const MAX_ENTRIES = 300;
const OPS_TRACE_EVENT = 'kshetranetra:ops-log';

type Listener = (entries: OpsLogEntry[]) => void;

let memoryCache: OpsLogEntry[] | null = null;
const listeners = new Set<Listener>();

function currentPath(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.location.pathname;
}

function nextId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function readStorage(): OpsLogEntry[] {
  if (memoryCache) return memoryCache;
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OpsLogEntry[];
    memoryCache = Array.isArray(parsed) ? parsed.slice(-MAX_ENTRIES) : [];
    return memoryCache;
  } catch {
    return [];
  }
}

function writeStorage(entries: OpsLogEntry[]): void {
  memoryCache = entries.slice(-MAX_ENTRIES);
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryCache));
  } catch {
    // Quota or private mode — keep in-memory only
  }
}

function notify(): void {
  const entries = readStorage();
  for (const listener of listeners) {
    try {
      listener(entries);
    } catch {
      // Never break callers
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPS_TRACE_EVENT));
  }
}

function sanitizeDetail(detail?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!detail) return undefined;
  const blocked = new Set([
    'api_key',
    'api_key_primary',
    'api_key_secondary',
    'password',
    'token',
    'access_token',
  ]);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(detail)) {
    if (blocked.has(key.toLowerCase())) {
      out[key] = '[redacted]';
    } else {
      out[key] = value;
    }
  }
  return out;
}

function shipToBackend(entry: OpsLogEntry): void {
  if (typeof window === 'undefined') return;
  if (entry.level !== 'warn' && entry.level !== 'error') return;
  const url = '/api/client-logs';
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      ts: entry.ts,
      level: entry.level,
      module: `ops:${entry.category}`,
      message: `[${entry.action}] ${entry.message}`,
      data: entry.detail,
    }),
    keepalive: true,
  }).catch(() => {});
}

function mapLoggerLevel(level: string): OpsLogLevel {
  if (level === 'error') return 'error';
  if (level === 'warn' || level === 'warning') return 'warn';
  return 'info';
}

function mapLoggerCategory(module: string): OpsLogCategory {
  const m = module.toLowerCase();
  if (m.includes('auth')) return 'auth';
  if (m.includes('api')) return 'api';
  if (m.includes('wargame') || m.includes('war-room')) return 'wargame';
  if (m.includes('settings') || m.includes('llm')) return 'settings';
  if (m.includes('app') || m.includes('nav')) return 'nav';
  return 'system';
}

export const opsLog = {
  record(input: OpsLogInput): OpsLogEntry {
    const entry: OpsLogEntry = {
      id: nextId(),
      ts: new Date().toISOString(),
      level: input.level ?? 'info',
      category: input.category,
      action: input.action.slice(0, 64),
      message: input.message.slice(0, 1024),
      detail: sanitizeDetail(input.detail),
      path: input.path ?? currentPath(),
    };

    const entries = readStorage();
    entries.push(entry);
    writeStorage(entries);
    notify();
    shipToBackend(entry);
    return entry;
  },

  ingestFromLogger(level: string, module: string, message: string, data?: unknown): void {
    const detail =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : data !== undefined
          ? { data }
          : undefined;

    this.record({
      level: mapLoggerLevel(level),
      category: mapLoggerCategory(module),
      action: module.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 64) || 'SYSTEM',
      message,
      detail,
    });
  },

  getEntries(): OpsLogEntry[] {
    return [...readStorage()].reverse();
  },

  getCounts(): { info: number; warn: number; error: number; success: number; total: number } {
    const counts = { info: 0, warn: 0, error: 0, success: 0, total: 0 };
    for (const entry of readStorage()) {
      counts[entry.level] += 1;
      counts.total += 1;
    }
    return counts;
  },

  clear(): void {
    writeStorage([]);
    notify();
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    listener(readStorage());
    return () => listeners.delete(listener);
  },

  exportText(): string {
    return this.getEntries()
      .slice()
      .reverse()
      .map((entry) => {
        const detail = entry.detail ? ` | ${JSON.stringify(entry.detail)}` : '';
        return `[${entry.ts}] ${entry.level.toUpperCase()} ${entry.category}/${entry.action} @ ${entry.path ?? '—'} — ${entry.message}${detail}`;
      })
      .join('\n');
  },

  exportJson(): string {
    return JSON.stringify(this.getEntries().slice().reverse(), null, 2);
  },
};