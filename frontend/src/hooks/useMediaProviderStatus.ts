'use client';

import { useEffect, useState } from 'react';
import { getImageSettings, type ImageSettingsResponse } from '@/lib/api';

export function useMediaProviderStatus() {
  const [settings, setSettings] = useState<ImageSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        const data = await getImageSettings();
        if (!cancelled) {
          setSettings(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load image settings');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    settings,
    provider: settings?.provider ?? 'mock',
    mediaReady: settings?.media_ready ?? false,
    providerWired: settings?.provider_wired ?? false,
    loading,
    error,
  };
}