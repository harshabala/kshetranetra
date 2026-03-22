"use client";

import { useEffect, useRef } from "react";
import type { EventDetail } from "@/lib/types";

import "leaflet/dist/leaflet.css";

interface Props {
  events: EventDetail[];
  center?: [number, number];
}

const eventColors: Record<string, string> = {
  combat: "#FF0044",
  movement: "#FFCC00",
  diplomatic: "#9966FF",
  supply: "#FF6600",
  naval: "#0088FF",
  cyber: "#00FF88",
  escalation: "#FF0044",
};

export default function TacticalMap({ events, center = [28.6, 77.2] }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      if (!mapRef.current || mapInstance.current) return;

      const map = L.map(mapRef.current, {
        center,
        zoom: 5,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
      }).addTo(map);

      mapInstance.current = map;
    });

    return () => {
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, [center]);

  useEffect(() => {
    import("leaflet").then((L) => {
      const map = mapInstance.current;
      if (!map) return;

      map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker) map.removeLayer(layer);
      });

      events.forEach((event) => {
        if (!event.location) return;

        const color = eventColors[event.event_type] || "#888";
        const marker = L.circleMarker([event.location.lat, event.location.lng], {
          radius: event.significance === "critical" ? 10 : event.significance === "high" ? 7 : 5,
          fillColor: color,
          fillOpacity: 0.8,
          color,
          weight: 1,
        }).addTo(map);

        marker.bindPopup(
          `<div style="color:#ccc;background:#1a1a2e;padding:8px;border-radius:4px;font-family:monospace;font-size:11px;">
            <strong style="color:${color}">${event.event_type.toUpperCase()}</strong><br/>
            ${event.description}
          </div>`,
          { className: "hud-popup" }
        );
      });
    });
  }, [events]);

  return <div ref={mapRef} className="w-full h-full" />;
}
