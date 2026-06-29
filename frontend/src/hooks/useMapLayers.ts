import { useEffect, useState } from "react";
import type { ApiMapLayerData } from "@/lib/types";
import { fetchMapLayers } from "@/lib/api";

export type ApiLayerToggle = "force_positions" | "supply_lines" | "air_defense_zones";

export const apiLayerLabels: Record<ApiLayerToggle, string> = {
  force_positions: "FORCES",
  supply_lines: "SUPPLY LINES",
  air_defense_zones: "AIR DEF ZONES",
};

export function useMapLayers(runId: string | null | undefined, currentStep?: number) {
  // Bases layer state
  const [basesEnabled, setBasesEnabled] = useState(false);
  const [showNavalBases, setShowNavalBases] = useState(true);
  const [showAirBases, setShowAirBases] = useState(true);

  const [apiLayerData, setApiLayerData] = useState<ApiMapLayerData | null>(null);
  const [visibleApiLayers, setVisibleApiLayers] = useState<Set<ApiLayerToggle>>(
    () => new Set<ApiLayerToggle>(["force_positions", "supply_lines", "air_defense_zones"]),
  );

  // Fetch map layers from API when runId + step changes
  useEffect(() => {
    if (!runId || currentStep === undefined || currentStep < 0) {
      setApiLayerData(null);
      return;
    }

    let cancelled = false;

    fetchMapLayers(runId, currentStep)
      .then((data) => {
        if (!cancelled) {
          setApiLayerData(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiLayerData(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [runId, currentStep]);

  return {
    basesEnabled,
    setBasesEnabled,
    showNavalBases,
    setShowNavalBases,
    showAirBases,
    setShowAirBases,
    apiLayerData,
    visibleApiLayers,
    setVisibleApiLayers
  };
}
