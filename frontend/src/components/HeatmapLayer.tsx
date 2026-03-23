"use client";

import { useEffect, useRef, useMemo } from "react";
import type { EventDetail } from "@/lib/types";

/**
 * Static centroid lookup for deriving approximate coordinates
 * from country ISO codes found in event actor fields.
 */
const COUNTRY_CENTROIDS: Record<string, [number, number]> = {
  IND: [20.5937, 78.9629],
  CHN: [35.8617, 104.1954],
  PAK: [30.3753, 69.3451],
  USA: [37.0902, -95.7129],
  RUS: [61.524, 105.3188],
  GBR: [55.3781, -3.436],
  FRA: [46.6034, 1.8883],
  DEU: [51.1657, 10.4515],
  JPN: [36.2048, 138.2529],
  KOR: [35.9078, 127.7669],
  PRK: [40.3399, 127.5101],
  IRN: [32.4279, 53.688],
  IRQ: [33.2232, 43.6793],
  ISR: [31.0461, 34.8516],
  SAU: [23.8859, 45.0792],
  TUR: [38.9637, 35.2433],
  UKR: [48.3794, 31.1656],
  TWN: [23.6978, 120.9605],
  AUS: [-25.2744, 133.7751],
  BRA: [-14.235, -51.9253],
  EGY: [26.8206, 30.8025],
  NGA: [9.082, 8.6753],
  ZAF: [-30.5595, 22.9375],
  AFG: [33.9391, 67.71],
  SYR: [34.8021, 38.9968],
  YEM: [15.5527, 48.5164],
  LBY: [26.3351, 17.2283],
  MMR: [21.9162, 95.956],
  PHL: [12.8797, 121.774],
  VNM: [14.0583, 108.2772],
  IDN: [-0.7893, 113.9213],
  MYS: [4.2105, 101.9758],
  THA: [15.87, 100.9925],
  BGD: [23.685, 90.3563],
  LKA: [7.8731, 80.7718],
  NPL: [28.3949, 84.124],
  POL: [51.9194, 19.1451],
  ROU: [45.9432, 24.9668],
  GRC: [39.0742, 21.8243],
  ITA: [41.8719, 12.5674],
  ESP: [40.4637, -3.7492],
  CAN: [56.1304, -106.3468],
  MEX: [23.6345, -102.5528],
  ARG: [-38.4161, -63.6167],
  COL: [4.5709, -74.2973],
  VEN: [6.4238, -66.5897],
  CUB: [21.5218, -77.7812],
};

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

/**
 * Attempt to extract a country code from the event's actors array,
 * then look it up in the centroids table.
 */
function centroidFromActors(actors: string[]): [number, number] | null {
  for (const actor of actors) {
    const upper = actor.toUpperCase().trim();
    // Direct ISO match
    if (COUNTRY_CENTROIDS[upper]) {
      return COUNTRY_CENTROIDS[upper];
    }
    // Try first 3 chars
    const prefix = upper.slice(0, 3);
    if (COUNTRY_CENTROIDS[prefix]) {
      return COUNTRY_CENTROIDS[prefix];
    }
  }
  return null;
}

function extractCoordinates(event: EventDetail): [number, number] | null {
  // 1. Direct location field
  if (event.location) {
    return [event.location.lat, event.location.lng];
  }

  // 2. From event data/outcome fields
  const data = event.outcome as Record<string, unknown> | null;
  if (data) {
    if (typeof data.latitude === "number" && typeof data.longitude === "number") {
      return [data.latitude, data.longitude];
    }
    if (Array.isArray(data.coordinates) && data.coordinates.length >= 2) {
      return [data.coordinates[0] as number, data.coordinates[1] as number];
    }
    const loc = data.location as Record<string, unknown> | undefined;
    if (loc && typeof loc.lat === "number" && typeof loc.lng === "number") {
      return [loc.lat, loc.lng];
    }
  }

  // 3. Derive from actor country codes
  return centroidFromActors(event.actors);
}

export default function HeatmapLayer({ events, mapInstance, currentStep }: Props) {
  const heatLayerRef = useRef<L.Layer | null>(null);

  const heatData = useMemo(() => {
    const points: [number, number, number][] = [];

    for (const event of events) {
      // Respect step filter if provided
      // Events don't have step_number directly on EventDetail - but if currentStep
      // is undefined we show all events
      const coords = extractCoordinates(event);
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
