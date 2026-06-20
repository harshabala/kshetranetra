"use client";

import { useEffect, useRef, useMemo } from "react";
import type { EventDetail } from "@/lib/types";
import { getEventCoordinates } from "@/lib/geoUtils";

const SEVERITY_WEIGHT: Record<string, number> = {
  low: 0.3,
  medium: 0.5,
  high: 0.8,
  critical: 1.0,
};

interface Props {
  events: EventDetail[];
  mapInstance: L.Map | null;
  currentStep?: number;
}

export default function HeatmapLayer({ events, mapInstance, currentStep }: Props) {
  const heatLayerRef = useRef<L.Layer | null>(null);

  const heatData = useMemo(() => {
    const points: [number, number, number][] = [];

    for (const event of events) {
      // Respect step filter if provided
      // Events don't have step_number directly on EventDetail - but if currentStep
      // is undefined we show all events
      const coords = getEventCoordinates(event);
      if (!coords) continue;

      const weight = SEVERITY_WEIGHT[event.significance] ?? 0.5;
      points.push([coords[0], coords[1], weight]);
    }

    return points;
  }, [events]);

  useEffect(() => {
    if (!mapInstance) return;

    let layer: L.Layer | null = null;

    import("leaflet").then((L) => {
      // Dynamic import of leaflet.heat side-effect module
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      import(/* webpackIgnore: true */ "leaflet.heat").then(() => {
        if (!mapInstance) return;

        layer = (L as typeof import("leaflet")).heatLayer(heatData, {
          radius: 25,
          blur: 15,
          maxZoom: 10,
          minOpacity: 0.35,
          gradient: {
            0.0: "#003300",
            0.25: "#00ff41",
            0.5: "#ffbf00",
            0.75: "#ff6600",
            1.0: "#ff3333",
          },
        });

        layer.addTo(mapInstance);
        heatLayerRef.current = layer;
      });
    });

    return () => {
      if (layer && mapInstance) {
        mapInstance.removeLayer(layer);
      }
      heatLayerRef.current = null;
    };
  }, [mapInstance, heatData]);

  // Update data when heatData changes and layer already exists
  useEffect(() => {
    if (heatLayerRef.current && heatData.length > 0) {
      (heatLayerRef.current as unknown as { setLatLngs(latlngs: [number, number, number][]): void }).setLatLngs(heatData);
    }
  }, [heatData]);

  return null;
}
