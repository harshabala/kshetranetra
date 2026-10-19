import { useEffect, useState } from "react";
import type { OsintEvent } from "@/lib/types";
import { fetchOsintEvents } from "@/lib/api";

export type OsintLayerToggle = "opensky" | "aishub" | "firms" | "openmeteo" | "reliefweb";

export const osintLayerLabels: Record<OsintLayerToggle, string> = {
  opensky: "FLIGHTS",
  aishub: "VESSELS",
  firms: "THERMAL",
  openmeteo: "WEATHER",
  reliefweb: "HUMANITARIAN",
};

export function useOsintEvents() {
  const [osintEvents, setOsintEvents] = useState<OsintEvent[]>([]);
  const [visibleOsintLayers, setVisibleOsintLayers] = useState<Set<OsintLayerToggle>>(
    () => new Set<OsintLayerToggle>(["opensky", "aishub", "firms", "openmeteo", "reliefweb"])
  );

  useEffect(() => {
    let cancelled = false;

    const fetchEvents = () => {
      fetchOsintEvents(undefined, 500)
        .then((data) => {
          // A malformed body must not crash the map's layer loop.
          if (!cancelled) {
            setOsintEvents(Array.isArray(data) ? data : []);
          }
        })
        .catch((e) => {
          console.error("Failed to fetch OSINT events", e);
        });
    };

    // Initial fetch
    fetchEvents();

    // Poll every 30 seconds
    const interval = setInterval(fetchEvents, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return {
    osintEvents,
    visibleOsintLayers,
    setVisibleOsintLayers,
  };
}
