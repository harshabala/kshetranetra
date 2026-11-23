"use client";

import { useEffect, useRef } from "react";
import type { MapAnnotation } from "@/lib/types";
import { escapeHtml, safeCssColor } from "@/lib/html";

const typeColors: Record<string, string> = {
  note: "#00ff41",
  warning: "#ffbf00",
  objective: "#48afff",
  observation: "#8da3ff",
};

const iconGlyphs: Record<string, string> = {
  pin: "\u{1F4CD}",
  flag: "\u2691",
  target: "\u2316",
  eye: "\u25C9",
};

interface Props {
  annotations: MapAnnotation[];
  currentStep?: number;
  mapInstance: L.Map | null;
  onDelete: (id: string) => void;
}

export default function AnnotationLayer({ annotations, currentStep, mapInstance, onDelete }: Props) {
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapInstance) return;

    import("leaflet").then((L) => {
      if (!layerGroupRef.current) {
        layerGroupRef.current = L.layerGroup().addTo(mapInstance);
      }

      const group = layerGroupRef.current;
      group.clearLayers();

      const visible = annotations.filter(
        (a) => a.step_number === null || a.step_number === undefined || a.step_number === currentStep,
      );

      visible.forEach((annotation) => {
        const dotColor = typeColors[annotation.annotation_type] || safeCssColor(annotation.color);
        const glyph = iconGlyphs[annotation.icon] || iconGlyphs.pin;

        const divIcon = L.divIcon({
          className: "annotation-marker",
          html: `<div style="
            display:flex;align-items:center;justify-content:center;
            width:28px;height:28px;
            border-radius:50%;
            border:2px solid ${dotColor};
            background:rgba(6,10,22,0.85);
            color:${dotColor};
            font-size:14px;
            box-shadow:0 0 10px ${dotColor}44;
            cursor:pointer;
          ">${escapeHtml(glyph)}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([annotation.latitude, annotation.longitude], { icon: divIcon });

        const typeBadgeColor = typeColors[annotation.annotation_type] || "#7d8187";
        const popupContent = document.createElement("div");
        popupContent.innerHTML = `
          <div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:10px 12px;border-radius:8px;font-family:'GeistMono',monospace;font-size:11px;min-width:180px;border:1px solid ${typeBadgeColor}33;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <strong style="color:${typeBadgeColor};font-size:12px;">${escapeHtml(annotation.title)}</strong>
              <span style="background:${typeBadgeColor}22;color:${typeBadgeColor};padding:2px 6px;border-radius:4px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">${escapeHtml(annotation.annotation_type)}</span>
            </div>
            <p style="color:#b0b8c8;margin:0 0 8px 0;line-height:1.4;">${escapeHtml(annotation.content)}</p>
            ${annotation.step_number !== null && annotation.step_number !== undefined ? `<p style="color:#7d8187;font-size:11px;margin:0 0 8px 0;">STEP ${escapeHtml(annotation.step_number)}</p>` : ""}
          </div>
        `;

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "DELETE";
        deleteBtn.style.cssText = `
          display:block;margin-top:6px;padding:3px 10px;font-family:'GeistMono',monospace;font-size:11px;
          letter-spacing:0.15em;color:#ff4d6d;background:rgba(255,77,109,0.1);border:1px solid rgba(255,77,109,0.3);
          border-radius:4px;cursor:pointer;width:100%;
        `;
        deleteBtn.addEventListener("click", () => {
          onDelete(annotation.id);
        });
        popupContent.querySelector("div")!.appendChild(deleteBtn);

        marker.bindPopup(popupContent, { className: "hud-popup", maxWidth: 280 });

        group.addLayer(marker);
      });
    });
  }, [annotations, currentStep, mapInstance, onDelete]);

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
