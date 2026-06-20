"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EventDetail } from "@/lib/types";
import { getEventCoordinates, haversineDistance } from "@/lib/geoUtils";

interface GeoSearchResult {
  event: EventDetail;
  coords: [number, number];
  distance: number;
}

interface Props {
  events: EventDetail[];
  mapInstance: L.Map | null;
  onResultsFound: (events: EventDetail[]) => void;
  onStepSelect?: (step: number) => void;
  /** All simulation steps needed to derive step_number for an event */
  allSteps?: { step_number: number; events: EventDetail[] }[];
}

const MIN_RADIUS_KM = 50;
const MAX_RADIUS_KM = 2000;
const DEFAULT_RADIUS_KM = 500;

export default function GeoSearch({
  events,
  mapInstance,
  onResultsFound,
  onStepSelect,
  allSteps,
}: Props) {
  const [searchCenter, setSearchCenter] = useState<[number, number] | null>(null);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);

  // Leaflet layer refs
  const pinMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const resultMarkersRef = useRef<L.CircleMarker[]>([]);

  // Compute results
  const results: GeoSearchResult[] = useMemo(() => {
    if (!searchCenter) return [];

    const matched: GeoSearchResult[] = [];
    for (const event of events) {
      const coords = getEventCoordinates(event);
      if (!coords) continue;
      const dist = haversineDistance(searchCenter[0], searchCenter[1], coords[0], coords[1]);
      if (dist <= radiusKm) {
        matched.push({ event, coords, distance: dist });
      }
    }

    matched.sort((a, b) => a.distance - b.distance);
    return matched;
  }, [events, searchCenter, radiusKm]);

  // Notify parent of results
  useEffect(() => {
    onResultsFound(results.map((r) => r.event));
  }, [results, onResultsFound]);

  // Click handler — attached when component mounts and search mode is active
  useEffect(() => {
    if (!mapInstance) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      setSearchCenter([e.latlng.lat, e.latlng.lng]);
    };

    mapInstance.on("click", handleClick);
    return () => {
      mapInstance.off("click", handleClick);
    };
  }, [mapInstance]);

  // Render / update map layers for search visualization
  useEffect(() => {
    if (!mapInstance) return;

    // Cleanup previous layers
    const cleanup = () => {
      if (pinMarkerRef.current) {
        mapInstance.removeLayer(pinMarkerRef.current);
        pinMarkerRef.current = null;
      }
      if (radiusCircleRef.current) {
        mapInstance.removeLayer(radiusCircleRef.current);
        radiusCircleRef.current = null;
      }
      for (const m of resultMarkersRef.current) {
        mapInstance.removeLayer(m);
      }
      resultMarkersRef.current = [];
    };

    if (!searchCenter) {
      cleanup();
      return;
    }

    import("leaflet").then((L) => {
      cleanup();

      // Pulsing search pin
      const pulseIcon = L.divIcon({
        className: "geo-search-pin",
        html: `<div style="
          position:relative;width:20px;height:20px;
        ">
          <div style="
            position:absolute;inset:0;border-radius:50%;
            background:#00ff41;opacity:0.3;
            animation:geo-pulse 1.5s ease-in-out infinite;
          "></div>
          <div style="
            position:absolute;inset:4px;border-radius:50%;
            background:#00ff41;border:2px solid #003300;
            box-shadow:0 0 12px #00ff41aa;
          "></div>
        </div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      pinMarkerRef.current = L.marker(searchCenter, { icon: pulseIcon, zIndexOffset: 1000 }).addTo(mapInstance);

      // Radius circle
      radiusCircleRef.current = L.circle(searchCenter, {
        radius: radiusKm * 1000,
        color: "#00ff41",
        weight: 1.5,
        dashArray: "8 6",
        fillColor: "#00ff41",
        fillOpacity: 0.04,
      }).addTo(mapInstance);

      // Result markers — highlighted green circles
      for (const r of results) {
        const marker = L.circleMarker(r.coords, {
          radius: 7,
          fillColor: "#00ff41",
          fillOpacity: 0.9,
          color: "#00ff41",
          weight: 2,
          className: "geo-search-result",
        }).addTo(mapInstance);

        marker.bindPopup(
          `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:8px 10px;border-radius:8px;font-family:'Space Mono',monospace;font-size:11px;">
            <strong style="color:#00ff41;display:block;margin-bottom:4px;">${r.event.event_type.toUpperCase()}</strong>
            <span style="color:#888;font-size:9px;">${Math.round(r.distance)}km away</span><br/>
            ${r.event.description.length > 120 ? r.event.description.slice(0, 120) + "..." : r.event.description}
          </div>`,
          { className: "hud-popup" },
        );

        resultMarkersRef.current.push(marker);
      }
    });

    return cleanup;
  }, [mapInstance, searchCenter, radiusKm, results]);

  // Inject CSS keyframes for pulse animation
  useEffect(() => {
    const styleId = "geo-search-pulse-style";
    if (document.getElementById(styleId)) return;
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      @keyframes geo-pulse {
        0%, 100% { transform: scale(1); opacity: 0.3; }
        50% { transform: scale(2.2); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      const el = document.getElementById(styleId);
      if (el) el.remove();
    };
  }, []);

  const clearSearch = useCallback(() => {
    setSearchCenter(null);
    setRadiusKm(DEFAULT_RADIUS_KM);
  }, []);

  const findStepForEvent = useCallback(
    (event: EventDetail): number | null => {
      if (!allSteps) return null;
      for (const step of allSteps) {
        if (step.events.includes(event)) return step.step_number;
      }
      return null;
    },
    [allSteps],
  );

  const significanceColor: Record<string, string> = {
    low: "text-gray-400 border-gray-600",
    medium: "text-kn-info border-kn-info/30",
    high: "text-kn-warning border-kn-warning/30",
    critical: "text-kn-hostile border-kn-hostile/30",
  };

  return (
    <div className="pointer-events-auto absolute left-5 bottom-24 z-[900] w-[min(92vw,22rem)] rounded-[16px] border border-kn-highlight/30 bg-[rgba(6,10,22,0.92)] backdrop-blur-md shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-kn-highlight shadow-[0_0_8px_rgba(0,255,65,0.6)] animate-pulse" />
          <span className="font-mono text-[9px] tracking-[0.3em] text-kn-highlight">GEO SEARCH</span>
        </div>
        <button
          type="button"
          onClick={clearSearch}
          className="rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[8px] tracking-[0.18em] text-gray-400 transition hover:border-kn-hostile/30 hover:text-kn-hostile"
        >
          CLEAR
        </button>
      </div>

      {/* Radius slider */}
      <div className="px-4 py-3 border-b border-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[8px] tracking-[0.2em] text-gray-500">SEARCH RADIUS</span>
          <span className="font-mono text-[10px] tracking-[0.15em] text-kn-highlight">{radiusKm} KM</span>
        </div>
        <input
          type="range"
          min={MIN_RADIUS_KM}
          max={MAX_RADIUS_KM}
          step={50}
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          className="w-full h-1 appearance-none bg-white/10 rounded-full outline-none cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3
            [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-kn-highlight
            [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(0,255,65,0.6)] [&::-webkit-slider-thumb]:cursor-pointer
            [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:bg-kn-highlight [&::-moz-range-thumb]:border-none [&::-moz-range-thumb]:cursor-pointer"
        />
        <div className="flex justify-between mt-1">
          <span className="font-mono text-[7px] text-gray-600">{MIN_RADIUS_KM}km</span>
          <span className="font-mono text-[7px] text-gray-600">{MAX_RADIUS_KM}km</span>
        </div>
      </div>

      {/* Results */}
      <div className="px-4 py-2.5">
        {!searchCenter ? (
          <p className="font-mono text-[9px] tracking-[0.2em] text-gray-500 text-center py-3 animate-pulse">
            CLICK MAP TO SET SEARCH POINT
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[9px] tracking-[0.18em] text-kn-highlight">
                {results.length} EVENT{results.length !== 1 ? "S" : ""} WITHIN {radiusKm}KM
              </span>
              <span className="font-mono text-[8px] tracking-[0.12em] text-gray-600">
                {searchCenter[0].toFixed(2)}, {searchCenter[1].toFixed(2)}
              </span>
            </div>

            {results.length === 0 ? (
              <p className="font-mono text-[9px] text-gray-500 text-center py-2">
                No events found in this area. Try increasing the radius.
              </p>
            ) : (
              <div className="max-h-[200px] overflow-y-auto space-y-1 scrollbar-hide">
                {results.map((r, i) => {
                  const step = findStepForEvent(r.event);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (step !== null && onStepSelect) {
                          onStepSelect(step);
                        }
                      }}
                      className="w-full text-left rounded-[8px] border border-white/5 bg-white/[0.02] px-3 py-2 transition hover:border-kn-highlight/20 hover:bg-white/[0.04] group"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`rounded-full border px-1.5 py-0.5 font-mono text-[7px] tracking-[0.12em] ${
                            significanceColor[r.event.significance] || "text-gray-400 border-gray-600"
                          }`}
                        >
                          {r.event.event_type.toUpperCase()}
                        </span>
                        <span className="font-mono text-[7px] text-gray-600">
                          {Math.round(r.distance)}km
                        </span>
                        {step !== null ? (
                          <span className="ml-auto font-mono text-[7px] text-gray-600 group-hover:text-kn-info transition">
                            STEP {step}
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-[9px] text-gray-400 leading-relaxed line-clamp-2">
                        {r.event.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
