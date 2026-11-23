"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MilitaryBase } from "@/lib/types";
import { getBases } from "@/lib/api";
import { escapeHtml } from "@/lib/html";

interface Props {
  mapInstance: L.Map | null;
  showNaval: boolean;
  showAir: boolean;
  /** ISO codes to filter; empty/undefined = show all */
  countryFilter?: string[];
}

const MIN_ZOOM_TO_SHOW = 4;

export default function BasesLayer({ mapInstance, showNaval, showAir, countryFilter }: Props) {
  const [bases, setBases] = useState<MilitaryBase[]>([]);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  // Fetch all bases once on mount
  useEffect(() => {
    let cancelled = false;
    getBases().then((data: any[]) => {
      if (!cancelled) setBases(data);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Filter bases by type and country
  const filteredBases = bases.filter((b) => {
    if (b.base_type === "naval" && !showNaval) return false;
    if (b.base_type === "air" && !showAir) return false;
    if (countryFilter && countryFilter.length > 0) {
      if (!countryFilter.includes(b.country)) return false;
    }
    return true;
  });

  // Render/update markers
  const renderMarkers = useCallback((L: typeof import("leaflet"), map: L.Map, basesToRender: MilitaryBase[]) => {
    if (!layerGroupRef.current) {
      layerGroupRef.current = L.layerGroup().addTo(map);
    }
    const lg = layerGroupRef.current;

    // Clear old markers
    lg.clearLayers();
    markersRef.current.clear();

    const zoom = map.getZoom();
    if (zoom < MIN_ZOOM_TO_SHOW) return;

    for (const base of basesToRender) {
      const isNaval = base.base_type === "naval";
      const color = isNaval ? "#48afff" : "#ff4d6d";
      const icon = isNaval ? "\u2693" : "\u2708"; // anchor / airplane

      const size = 16;
      const divIcon = L.divIcon({
        className: "base-marker-icon",
        html: `<div style="
          display:flex;align-items:center;justify-content:center;
          width:${size}px;height:${size}px;
          border-radius:50%;
          border:1.5px solid ${color}88;
          background:rgba(6,10,22,0.75);
          color:${color};
          font-size:11px;
          cursor:pointer;
          opacity:0.85;
        ">${icon}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([base.lat, base.lng], { icon: divIcon });

      marker.bindPopup(
        `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:8px 10px;border-radius:8px;font-family:'GeistMono',monospace;font-size:11px;">
          <strong style="color:${color};display:block;margin-bottom:4px;">${escapeHtml(base.name)}</strong>
          <span style="color:#7d8187;">${escapeHtml(base.base_type.toUpperCase())} BASE | ${escapeHtml(base.country)}</span><br/>
          <span style="color:#666;">Capacity: ${escapeHtml(base.capacity)}</span>
        </div>`,
        { className: "hud-popup" },
      );

      lg.addLayer(marker);
      markersRef.current.set(base.id, marker);
    }
  }, []);

  // Re-render when filters or map change
  useEffect(() => {
    if (!mapInstance) return;

    let L: typeof import("leaflet");

    const update = () => {
      if (L) renderMarkers(L, mapInstance, filteredBases);
    };

    import("leaflet").then((leaflet) => {
      L = leaflet;
      update();

      // Show/hide based on zoom
      mapInstance.on("zoomend", update);
    });

    return () => {
      mapInstance.off("zoomend", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapInstance, filteredBases, renderMarkers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (layerGroupRef.current && mapInstance) {
        mapInstance.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
    };
  }, [mapInstance]);

  return null;
}
