'use client';

import { useEffect, useMemo, useState } from 'react';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import { useApiData } from '@/hooks/useApiData';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import {
  updateImageSettings,
  type ImageSettingsResponse,
} from '@/lib/api';
import { opsLog } from '@/lib/ops-log';

type ImageProvider = 'mock' | 'openai' | 'imagen' | 'flux' | 'replicate';

/** Providers listed in UI but not yet wired in the backend image service. */
export const STUB_IMAGE_PROVIDERS: ReadonlySet<ImageProvider> = new Set();

export function isStubImageProvider(provider: ImageProvider): boolean {
  return STUB_IMAGE_PROVIDERS.has(provider);
}

const STUB_PROVIDER_WARNING =
  'This provider is not wired yet — generation will fail. Use mock for local/CI.';

const PROVIDER_OPTIONS: Array<{
  id: ImageProvider;
  label: string;
  note?: string;
  keyLink?: { href: string; label: string };
}> = [
  {
    id: 'mock',
    label: 'Mock (placeholder PNG)',
    note: 'No API key required — safe for local dev and CI.',
  },
  {
    id: 'openai',
    label: 'OpenAI Images',
    keyLink: { href: 'https://platform.openai.com/api-keys', label: 'Get OpenAI API key' },
    note: 'Uses gpt-image-1 for per-turn theater art.',
  },
  {
    id: 'imagen',
    label: 'Google Imagen',
    keyLink: { href: 'https://aistudio.google.com/apikey', label: 'Get Google API key' },
    note: 'Uses Imagen 3 for per-turn theater art.',
  },
  {
    id: 'flux',
    label: 'Flux (fal.ai)',
    keyLink: { href: 'https://fal.ai/dashboard/keys', label: 'Get fal.ai API key' },
    note: 'Uses Flux Schnell via fal.ai for fast scene imagery.',
  },
  {
    id: 'replicate',
    label: 'Replicate (Flux Schnell)',
    keyLink: { href: 'https://replicate.com/account/api-tokens', label: 'Get Replicate token' },
    note: 'Uses black-forest-labs/flux-schnell on Replicate.',
  },
];

function isImageProvider(value: string): value is ImageProvider {
  return PROVIDER_OPTIONS.some((option) => option.id === value);
}

export default function ImageSettingsPanel() {
  const { data, loading, apiError, refetch } = useApiData<ImageSettingsResponse>('/api/settings/image');

  const [provider, setProvider] = useState<ImageProvider>('mock');
  const [apiKey, setApiKey] = useState('');
  const [clearKey, setClearKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setProvider(isImageProvider(data.provider) ? data.provider : 'mock');
  }, [data]);

  const providerConfig = useMemo(
    () => PROVIDER_OPTIONS.find((option) => option.id === provider) ?? PROVIDER_OPTIONS[0],
    [provider]
  );

  const needsKey = provider !== 'mock';
  const isStubProvider = isStubImageProvider(provider);
  const ready = data?.media_ready ?? false;
  const hideAuthBanner = apiError?.code === 'AUTH_REQUIRED';

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      opsLog.record({
        category: 'settings',
        level: 'info',
        action: 'SETTINGS_IMAGE_SAVE',
        message: 'Saving image generation settings',
        detail: { provider },
      });
      const updated = await updateImageSettings({
        provider,
        ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
        ...(clearKey ? { clear_key: true } : {}),
      });
      setApiKey('');
      setClearKey(false);
      setSaveMessage(
        isStubImageProvider(provider)
          ? `Image settings saved, but ${provider} is not wired yet — generation will fail until you switch to mock or a live provider.`
          : 'Image settings saved. Wargame turns will use this provider immediately.'
      );
      opsLog.record({
        category: 'settings',
        level: 'success',
        action: 'SETTINGS_IMAGE_SAVE_OK',
        message: 'Image generation settings saved',
        detail: { provider: updated.provider, status: updated.status },
      });
      await refetch();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save image settings';
      setSaveError(message);
      opsLog.record({
        category: 'settings',
        level: 'error',
        action: 'SETTINGS_IMAGE_SAVE_FAIL',
        message,
        detail: { provider },
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {!hideAuthBanner && <ApiErrorBanner error={apiError} />}

      {loading && (
        <div className="font-mono text-[11px] text-accent-sunset animate-pulse">CHECKING IMAGE PROVIDER…</div>
      )}

      {!loading && (
        <>
          <div
            className={`hud-panel p-6 rounded-sm border ${
              ready ? 'border-accent-breeze/50 bg-accent-breeze/5' : 'border-accent-sunset/50 bg-accent-sunset/5'
            }`}
          >
            <div className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-2">STATUS</div>
            <div className="text-2xl font-normal text-ink">
              {ready ? 'IMAGE ENGINE READY' : needsKey ? 'API KEY REQUIRED' : 'CONFIGURE PROVIDER'}
            </div>
            {data && (
              <p className="mt-2 text-sm text-ink/60">
                Provider: <span className="text-accent-sunset-soft">{data.provider}</span>
                {' · '}
                Max per session: <span className="text-accent-sunset-soft">{data.max_per_session}</span>
                {data.config_source && (
                  <>
                    {' '}
                    · Source: <span className="text-accent-sunset-soft">{data.config_source}</span>
                  </>
                )}
              </p>
            )}
          </div>

          <form onSubmit={handleSave} className="hud-panel p-6 rounded-sm space-y-5">
            <div>
              <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset uppercase">
                Image generation
              </h2>
              <p className="mt-2 text-sm text-body/80">
                Provider and API key for per-turn wargame theater art. OAuth sign-in is planned for a future release.
              </p>
            </div>

            <label className="block space-y-2">
              <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">Provider</span>
              <select
                value={provider}
                onChange={(event) => {
                  setProvider(event.target.value as ImageProvider);
                  setSaveError(null);
                  setSaveMessage(null);
                }}
                className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            {isStubProvider && (
              <div
                role="alert"
                className="rounded-sm border border-accent-sunset/50 bg-accent-sunset/15 px-4 py-3"
              >
                <p className="font-mono text-xs text-accent-sunset">{STUB_PROVIDER_WARNING}</p>
              </div>
            )}

            <div className="rounded-sm border border-hairline bg-canvas-soft/20 px-4 py-3 text-sm text-body-mid">
              <span className="font-mono text-[11px] tracking-caption-mono-sm uppercase text-body-mid">
                Max images per session
              </span>
              <p className="mt-1 text-ink font-mono text-xs">{data?.max_per_session ?? '—'} (env limit)</p>
            </div>

            {needsKey && (
              <div className="space-y-2 pt-2 border-t border-hairline">
                <Input
                  label="API key"
                  type="password"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder={
                    data?.api_key_masked
                      ? `Saved: ${data.api_key_masked}`
                      : `Paste ${providerConfig.label} API key`
                  }
                  autoComplete="off"
                  className="font-mono text-xs"
                />
                {data?.api_key_set && (
                  <label className="flex items-center gap-2 text-xs text-body-mid">
                    <input
                      type="checkbox"
                      checked={clearKey}
                      onChange={(event) => setClearKey(event.target.checked)}
                      className="rounded border-hairline"
                    />
                    Remove saved API key
                  </label>
                )}
              </div>
            )}

            {providerConfig.note && <p className="text-sm text-body/80">{providerConfig.note}</p>}

            {saveMessage && <p className="text-sm text-accent-breeze font-mono">{saveMessage}</p>}
            {saveError && <p className="text-sm text-hostile font-mono">{saveError}</p>}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save settings'}
              </Button>
              {providerConfig.keyLink && (
                <a
                  href={providerConfig.keyLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-full border border-accent-twilight/40 text-accent-twilight text-xs font-mono tracking-caption-mono-sm hover:bg-accent-twilight/10 inline-flex items-center"
                >
                  {providerConfig.keyLink.label}
                </a>
              )}
            </div>

            <p className="text-xs text-body-mid border-t border-hairline pt-4">
              Provider setup and env vars:{' '}
              <code className="font-mono text-accent-sunset-soft">docs/IMAGE_SETUP.md</code>
            </p>
          </form>
        </>
      )}
    </div>
  );
}