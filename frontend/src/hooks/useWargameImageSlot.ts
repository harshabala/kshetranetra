'use client';

import { useCallback, useEffect, useState } from 'react';
import { useWargameImagePollSlot } from '@/contexts/WargameImagePollContext';
import { fetchWargameImage, getWargameImageStatus } from '@/lib/api';
import { AuthManager } from '@/lib/auth';
import type { ImageGenerationStatus } from '@/lib/wargame';

const POLL_MS = 1500;
const MAX_POLL_MS = 20000;

interface UseWargameImageSlotOptions {
  sessionId: string;
  turn: number;
  slot: string;
  enabled?: boolean;
}

export function useWargameImageSlot({
  sessionId,
  turn,
  slot,
  enabled = true,
}: UseWargameImageSlotOptions) {
  const { acquirePoll, releasePoll } = useWargameImagePollSlot();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ImageGenerationStatus | 'loading'>('loading');

  const tryLoad = useCallback(async () => {
    if (!AuthManager.hasSession()) {
      await AuthManager.ensureGuestBackendSession();
    }
    const blob = await fetchWargameImage(sessionId, turn, slot);
    const url = URL.createObjectURL(blob);
    setObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setStatus('ready');
    return true;
  }, [sessionId, slot, turn]);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    const started = Date.now();

    async function poll() {
      let acquired = false;
      try {
        await acquirePoll();
        acquired = true;
        if (cancelled) return;

        while (!cancelled && Date.now() - started < MAX_POLL_MS) {
          try {
            await tryLoad();
            return;
          } catch {
            try {
              if (!AuthManager.hasSession()) {
                await AuthManager.ensureGuestBackendSession();
              }
              const response = await getWargameImageStatus(sessionId, turn);
              const slotStatus = response.image_status[slot] as ImageGenerationStatus | undefined;
              if (slotStatus === 'art_unavailable') {
                try {
                  await tryLoad();
                } catch {
                  // Placeholder should exist; diagram fallback will render.
                }
                setStatus('art_unavailable');
                return;
              }
              if (
                slotStatus === 'failed' ||
                slotStatus === 'skipped' ||
                slotStatus === 'budget_exceeded'
              ) {
                setStatus(slotStatus);
                return;
              }
            } catch {
              // Keep polling.
            }
          }

          await new Promise((resolve) => window.setTimeout(resolve, POLL_MS));
        }

        if (!cancelled) {
          setStatus('failed');
        }
      } finally {
        if (acquired) {
          releasePoll();
        }
      }
    }

    setStatus('loading');
    setObjectUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    void poll();

    return () => {
      cancelled = true;
    };
  }, [acquirePoll, enabled, releasePoll, sessionId, slot, tryLoad, turn]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  return { objectUrl, status };
}