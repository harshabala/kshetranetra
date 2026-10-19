/**
 * Base URL for API calls. Browsers always go same-origin through the Next.js
 * `/api/*` rewrite, so the HttpOnly session cookie is sent no matter where the
 * backend is hosted; server-side code talks to the backend directly.
 */
export function apiBase(): string {
  if (typeof window !== 'undefined') return '';
  return process.env.NEXT_PUBLIC_API_URL || process.env.BACKEND_URL || 'http://localhost:8000';
}
