/**
 * Helpers for the few places that must build HTML strings (Leaflet popups,
 * tooltips, and divIcons). Everything interpolated there can originate from
 * LLM output, player text, or other users' annotations, so it must be escaped.
 */

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
};

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

const SAFE_CSS_COLOR =
  /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}|rgba?\(\s*[\d.\s,%]+\)|hsla?\(\s*[\d.\s,%deg]+\))$/;

/** Return `value` if it is a plain CSS colour literal, else `fallback`. */
export function safeCssColor(value: unknown, fallback = '#888888'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return SAFE_CSS_COLOR.test(trimmed) ? trimmed : fallback;
}
