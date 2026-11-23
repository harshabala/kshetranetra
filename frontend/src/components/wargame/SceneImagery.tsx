'use client';

import { useEffect, useMemo, useState } from 'react';
import TheaterDiagram from '@/components/wargame/TheaterDiagram';
import { useMediaProviderStatus } from '@/hooks/useMediaProviderStatus';
import { useWargameImageSlot } from '@/hooks/useWargameImageSlot';
import type { ImageRequest, MapState, SceneVisuals } from '@/lib/wargame';

interface SceneImageryProps {
  sessionId: string;
  turn: number;
  visuals: SceneVisuals;
  map: MapState;
  mediaReady?: boolean;
}

function slotLabel(slot: string): string {
  return slot.replace(/_/g, ' ');
}

function typeLabel(type: string): string {
  return type.replace(/_/g, ' ');
}

function SceneImageSlot({
  sessionId,
  turn,
  request,
  map,
}: {
  sessionId: string;
  turn: number;
  request: ImageRequest;
  map: MapState;
}) {
  const { objectUrl, status } = useWargameImageSlot({
    sessionId,
    turn,
    slot: request.slot,
  });
  const [imageVisible, setImageVisible] = useState(false);
  const [badgeMotion, setBadgeMotion] = useState<'enter' | 'visible'>('enter');

  const isLoading = status === 'loading' || status === 'pending';
  const isArtUnavailable = status === 'art_unavailable';

  useEffect(() => {
    if (objectUrl) {
      setImageVisible(false);
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setImageVisible(true));
      });
      return () => cancelAnimationFrame(frame);
    }
    setImageVisible(false);
  }, [objectUrl]);

  useEffect(() => {
    if (isLoading) {
      setBadgeMotion('enter');
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setBadgeMotion('visible'));
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isLoading]);

  return (
    <article className="overflow-hidden rounded-sm border border-hairline bg-canvas-soft">
      <div className="relative aspect-video w-full min-h-[200px] bg-canvas">
        {objectUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={objectUrl}
            alt={`${request.type} — ${request.prompt_hint}`}
            className="wargame-art-crossfade h-full w-full object-cover"
            data-visible={imageVisible ? 'true' : 'false'}
          />
        ) : (
          <TheaterDiagram
            map={map}
            caption={
              isLoading
                ? `Generating ${typeLabel(request.type)} art…`
                : isArtUnavailable
                  ? `Art unavailable · schematic ${typeLabel(request.type)}`
                  : `Diagram fallback · ${typeLabel(request.type)}`
            }
          />
        )}
        {isLoading ? (
          <div
            className="wargame-banner-enter pointer-events-none absolute inset-x-0 top-0 flex justify-center p-3"
            data-motion={badgeMotion}
          >
            <span className="rounded-sm border border-accent-sunset/30 bg-canvas/80 px-2 py-1 font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
              Rendering…
            </span>
          </div>
        ) : null}
      </div>
      <div className="space-y-1 border-t border-hairline px-3 py-2">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-caption-mono-sm">
          <span className="text-accent-sunset">{slotLabel(request.slot)}</span>
          <span className="text-body-mid">{typeLabel(request.type)}</span>
        </div>
        <p className="line-clamp-2 font-mono text-[11px] text-body-mid">{request.prompt_hint}</p>
        <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid/80">
          {status === 'ready'
            ? 'Art loaded'
            : isLoading
              ? 'Art in progress'
              : isArtUnavailable
                ? 'Provider declined prompt — placeholder art'
                : 'Using diagram fallback'}
        </p>
      </div>
    </article>
  );
}

export default function SceneImagery({
  sessionId,
  turn,
  visuals,
  map,
  mediaReady: mediaReadyProp,
}: SceneImageryProps) {
  const requests = visuals.image_requests;
  const { mediaReady: fetchedMediaReady, provider, loading: settingsLoading } = useMediaProviderStatus();
  const mediaReady = mediaReadyProp ?? fetchedMediaReady;

  const allRequestsFailed = useMemo(() => {
    if (!requests.length) return false;
    const statuses = requests.map((request) => visuals.image_status?.[request.slot]);
    return statuses.every(
      (status) =>
        status === 'failed' ||
        status === 'budget_exceeded' ||
        status === 'skipped' ||
        status === 'art_unavailable'
    );
  }, [requests, visuals.image_status]);

  const showArtDisabled =
    !settingsLoading &&
    ((!mediaReady && provider !== 'mock') || (provider === 'mock' && allRequestsFailed));

  if (!requests.length) return null;

  return (
    <section className="hud-panel overflow-hidden">
      <div className="border-b border-hairline px-4 py-2 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
        Theater imagery
      </div>
      {showArtDisabled ? (
        <div
          role="status"
          className="border-b border-accent-sunset/30 bg-accent-sunset/10 px-4 py-3 font-mono text-[11px] text-accent-sunset"
        >
          Art generation disabled — configure provider in Settings
        </div>
      ) : null}
      <div className="grid gap-3 p-3 sm:grid-cols-2">
        {requests.map((request) => (
          <SceneImageSlot
            key={`${turn}-${request.slot}`}
            sessionId={sessionId}
            turn={turn}
            request={request}
            map={map}
          />
        ))}
      </div>
    </section>
  );
}