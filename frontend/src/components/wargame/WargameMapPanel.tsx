'use client';

import ErrorBoundary from '@/components/ErrorBoundary';
import TheaterDiagram from '@/components/wargame/TheaterDiagram';
import { DynamicTacticalMap } from '@/lib/dynamic-heavy';
import type { EventDetail } from '@/lib/types';
import type { MapState } from '@/lib/wargame';

interface WargameMapPanelProps {
  center: [number, number];
  wargameMap: MapState;
  highlightPulseKey: number;
}

function MapFallback({
  map,
  highlightPulseKey,
}: {
  map: MapState;
  highlightPulseKey: number;
}) {
  return (
    <div className="flex h-full min-h-[220px] flex-col">
      <TheaterDiagram map={map} className="flex-1" highlightPulseKey={highlightPulseKey} />
      <p className="border-t border-hairline px-3 py-2 font-mono text-[11px] text-accent-sunset">
        Interactive map unavailable — showing diagram fallback. Reload if this persists after an update.
      </p>
    </div>
  );
}

export default function WargameMapPanel({
  center,
  wargameMap,
  highlightPulseKey,
}: WargameMapPanelProps) {
  return (
    <ErrorBoundary
      label="TACTICAL MAP"
      fallback={<MapFallback map={wargameMap} highlightPulseKey={highlightPulseKey} />}
    >
      <DynamicTacticalMap
        events={[] as EventDetail[]}
        center={center}
        wargameMap={wargameMap}
        wargameMode
        highlightPulseKey={highlightPulseKey}
      />
    </ErrorBoundary>
  );
}