/** Whether the configured LLM game master can resolve turns. */
export function isEngineReady(settings: {
  engine_ready?: boolean;
  api_key_set?: boolean;
  provider?: string;
  reachable?: boolean;
}): boolean {
  const provider = settings.provider || '';
  if (provider === 'composer') return true;
  if (settings.engine_ready) return true;
  if (provider === 'ollama' && settings.reachable) return true;
  return Boolean(settings.api_key_set && settings.reachable);
}
