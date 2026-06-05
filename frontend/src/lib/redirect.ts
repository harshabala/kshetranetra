/** Safe post-login redirect — blocks open redirects and external URLs. */
export function safeNextPath(raw: string | null | undefined, defaultPath = '/war-room'): string {
  if (!raw || typeof raw !== 'string') return defaultPath;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return defaultPath;
  if (trimmed.includes('://') || trimmed.includes('\\')) return defaultPath;
  return trimmed;
}