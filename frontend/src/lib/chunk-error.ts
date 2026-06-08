const CHUNK_ERROR_RE =
  /Loading CSS chunk|Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module/i;

export function isChunkLoadError(message: string): boolean {
  return CHUNK_ERROR_RE.test(message);
}

export function formatUserFacingError(message: string): string {
  if (isChunkLoadError(message)) {
    return 'A map module failed to load (stale cache after an update). Reload the page to continue.';
  }
  return message || 'An unexpected error occurred.';
}

export function reloadApp(): void {
  window.location.reload();
}