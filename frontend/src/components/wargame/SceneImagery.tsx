'use client';

import { useEffect, useState } from 'react';
import TheaterDiagram from '@/components/wargame/TheaterDiagram';
import { useWargameImageSlot } from '@/hooks/useWargameImageSlot';
import type { ImageRequest, MapState, SceneVisuals } from '@/lib/wargame';

interface SceneImageryProps {
  sessionId: string;
  turn: number;
  visuals: SceneVisuals;
  map: MapState;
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
                : `Diagram fallback · ${typeLabel(request.type)}`
            }
          />
        )}
        {isLoading ? (
          <div
            className="wargame-banner-enter pointer-events-none absolute inset-x-0 top-0 flex justify-center p-3"
            data-motion={badgeMotion}
          >
            <span className="rounded-sm border border-accent-sunset/30 bg-canvas/80 px-2 py-1 font-mono text-[8px] uppercase tracking-caption-mono-sm text-accent-sunset">
              Rendering…
            </span>
          </div>
        ) : null}
      </div>
      <div className="space-y-1 border-t border-hairline px-3 py-2">
        <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-caption-mono-sm">
          <span className="text-accent-sunset">{slotLabel(request.slot)}</span>
          <span className="text-body-mid">{typeLabel(request.type)}</span>
        </div>
        <p className="line-clamp-2 font-mono text-[10px] text-body-mid">{request.prompt_hint}</p>
        <p className="font-mono text-[8px] uppercase tracking-caption-mono-sm text-body-mid/80">
          {status === 'ready' ? 'Art loaded' : isLoading ? 'Art in progress' : 'Using diagram fallback'}
        </p>
      </div>
    </article>
  );
}

export default function SceneImagery({ sessionId, turn, visuals, map }: SceneImageryProps) {
  const requests = visuals.image_requests;

  if (!requests.length) return null;

  return (
    <section className="hud-panel overflow-hidden">
      <div className="border-b border-hairline px-4 py-2 font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
        Theater imagery
      </div>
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