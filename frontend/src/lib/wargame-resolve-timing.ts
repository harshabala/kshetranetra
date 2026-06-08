const STORAGE_KEY = 'kn-wargame-resolve-ms';

function readSamples(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => typeof n === 'number' && n > 0).slice(-20);
  } catch {
    return [];
  }
}

export function recordResolveDurationMs(ms: number): void {
  if (typeof window === 'undefined' || ms <= 0) return;
  const samples = [...readSamples(), ms].slice(-20);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
}

export function getResolveP50Ms(): number | null {
  const samples = readSamples();
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

export function formatResolveEta(ms: number | null): string | null {
  if (ms == null) return null;
  const seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds < 60) return `~${seconds}s typical`;
  const minutes = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `~${minutes}m ${rem}s typical` : `~${minutes}m typical`;
}