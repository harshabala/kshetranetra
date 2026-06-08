'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchWargameImage,
  getWargameImageStatus,
  wargameImagePath,
} from '@/lib/api';
import type { ImageGenerationStatus, ImageRequest, SceneVisuals } from '@/lib/wargame';

interface SceneImageryProps {
  sessionId: string;
  turn: number;
  visuals: SceneVisuals;
}

type SlotState = {
  status: ImageGenerationStatus;
  objectUrl: string | null;
};

const POLL_MS = 2000;

function slotLabel(slot: string): string {
  return slot.replace(/_/g, ' ');
}

export default function SceneImagery({ sessionId, turn, visuals }: SceneImageryProps) {
  const requests = visuals.image_requests;

  const initialStatus = useMemo(() => {
    const map: Record<string, ImageGenerationStatus> = {};
    for (const request of requests) {
      const raw = visuals.image_status?.[request.slot];
      map[request.slot] =
        raw === 'ready' ||
        raw === 'failed' ||
        raw === 'skipped' ||
        raw === 'budget_exceeded'
          ? raw
          : 'pending';
    }
    return map;
  }, [requests, visuals.image_status]);

  const [slots, setSlots] = useState<Record<string, SlotState>>({});

  const loadImage = useCallback(
    async (slot: string) => {
      try {
        const blob = await fetchWargameImage(sessionId, turn, slot);
        const objectUrl = URL.createObjectURL(blob);
        setSlots((prev) => ({
          ...prev,
          [slot]: { status: 'ready', objectUrl },
        }));
      } catch {
        // Image endpoint may still be warming up.
      }
    },
    [sessionId, turn]
  );

  const refreshStatus = useCallback(async () => {
    try {
      const response = await getWargameImageStatus(sessionId, turn);
      setSlots((prev) => {
        const next: Record<string, SlotState> = { ...prev };
        for (const request of requests) {
          const status =
            (response.image_status[request.slot] as ImageGenerationStatus | undefined) ??
            prev[request.slot]?.status ??
            initialStatus[request.slot] ??
            'pending';
          const objectUrl = prev[request.slot]?.objectUrl ?? null;
          next[request.slot] = { status, objectUrl };
          if (status === 'ready' && !objectUrl) {
            void loadImage(request.slot);
          }
        }
        return next;
      });
    } catch {
      // Status endpoint may lag behind background generation.
    }
  }, [initialStatus, loadImage, requests, sessionId, turn]);

  useEffect(() => {
    const state: Record<string, SlotState> = {};
    for (const request of requests) {
      state[request.slot] = {
        status: initialStatus[request.slot] ?? 'pending',
        objectUrl: null,
      };
    }
    setSlots(state);
  }, [initialStatus, requests, sessionId, turn]);

  useEffect(() => {
    void refreshStatus();
    const timer = window.setInterval(() => {
      void refreshStatus();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [refreshStatus]);

  useEffect(() => {
    return () => {
      for (const entry of Object.values(slots)) {
        if (entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
      }
    };
  }, [slots]);

  if (!requests.length) return null;

  return (
    <section className="hud-panel overflow-hidden">
      <div className="border-b border-hairline px-4 py-2 font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
        Theater imagery
      </div>
      <div className="grid gap-3 p-3 sm:grid-cols-2">
        {requests.map((request) => (
          <ImageSlotCard
            key={`${turn}-${request.slot}`}
            request={request}
            state={slots[request.slot]}
            imagePath={wargameImagePath(sessionId, turn, request.slot)}
          />
        ))}
      </div>
    </section>
  );
}

function ImageSlotCard({
  request,
  state,
  imagePath,
}: {
  request: ImageRequest;
  state: SlotState | undefined;
  imagePath: string;
}) {
  const status = state?.status ?? 'pending';
  const objectUrl = state?.objectUrl;
  const isReady = status === 'ready' && !!objectUrl;
  const isFailed = status === 'failed' || status === 'budget_exceeded';

  return (
    <article className="overflow-hidden rounded-sm border border-hairline bg-canvas-soft">
      <div className="relative aspect-video w-full bg-canvas">
        {isReady ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={objectUrl}
            alt={`${request.type} — ${request.prompt_hint}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <div className="h-12 w-full max-w-[220px] animate-pulse rounded-sm bg-canvas" />
            <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
              {isFailed ? 'Imagery unavailable' : 'Generating scene art…'}
            </p>
          </div>
        )}
      </div>
      <div className="space-y-1 border-t border-hairline px-3 py-2">
        <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-caption-mono-sm">
          <span className="text-accent-sunset">{slotLabel(request.slot)}</span>
          <span className="text-body-mid">{request.type}</span>
        </div>
        <p className="line-clamp-2 font-mono text-[10px] text-body-mid">{request.prompt_hint}</p>
        <p className="truncate font-mono text-[8px] text-body-mid/70" title={imagePath}>
          {imagePath}
        </p>
      </div>
    </article>
  );
}