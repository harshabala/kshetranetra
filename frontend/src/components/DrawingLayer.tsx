"use client";

import { useEffect, useRef } from "react";
import type { MapDrawing } from "@/lib/types";
import { escapeHtml, safeCssColor } from "@/lib/html";

interface Props {
  drawings: MapDrawing[];
  currentStep?: number;
  mapInstance: L.Map | null;
  onDelete: (id: string) => void;
}

export default function DrawingLayer({ drawings, currentStep, mapInstance, onDelete }: Props) {
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapInstance) return;

    import("leaflet").then((L) => {
      if (!layerGroupRef.current) {
        layerGroupRef.current = L.layerGroup().addTo(mapInstance);
      }

      const group = layerGroupRef.current;
      group.clearLayers();

      const visible = drawings.filter(
        (d) => d.step_number === null || d.step_number === undefined || d.step_number === currentStep,
      );

      visible.forEach((drawing) => {
        let shape: L.Layer | null = null;
        const coords = drawing.coordinates;
        const shapeOpts = {
          color: drawing.color,
          weight: drawing.stroke_width,
          fillColor: drawing.color,
          fillOpacity: drawing.fill_opacity,
          opacity: 0.85,
        };

        if (drawing.drawing_type === "polygon" && Array.isArray(coords)) {
          const latLngs = (coords as number[][]).map((c) => [c[0], c[1]] as [number, number]);
          shape = L.polygon(latLngs, shapeOpts);
        } else if (drawing.drawing_type === "polyline" && Array.isArray(coords)) {
          const latLngs = (coords as number[][]).map((c) => [c[0], c[1]] as [number, number]);
          shape = L.polyline(latLngs, { ...shapeOpts, fill: false });
        } else if (drawing.drawing_type === "rectangle" && Array.isArray(coords)) {
          const points = coords as number[][];
          if (points.length >= 2) {
            const bounds: L.LatLngBoundsExpression = [
              [points[0][0], points[0][1]],
              [points[1][0], points[1][1]],
            ];
            shape = L.rectangle(bounds, shapeOpts);
          }
        } else if (drawing.drawing_type === "circle" && !Array.isArray(coords)) {
          const circleData = coords as { center: number[]; radius: number };
          if (circleData.center && circleData.radius) {
            shape = L.circle([circleData.center[0], circleData.center[1]], {
              ...shapeOpts,
              radius: circleData.radius,
            });
          }
        }

        if (shape) {
          // Create popup with label and delete button
          const popupContent = document.createElement("div");
          popupContent.innerHTML = `
            <div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:10px 12px;border-radius:8px;font-family:'GeistMono',monospace;font-size:11px;min-width:160px;border:1px solid ${safeCssColor(drawing.color)}33;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                <strong style="color:${safeCssColor(drawing.color)};font-size:12px;">${escapeHtml(drawing.label || drawing.drawing_type.toUpperCase())}</strong>
                <span style="background:${safeCssColor(drawing.color)}22;color:${safeCssColor(drawing.color)};padding:2px 6px;border-radius:4px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">${escapeHtml(drawing.drawing_type)}</span>
              </div>
              ${drawing.step_number !== null && drawing.step_number !== undefined ? `<p style="color:#7d8187;font-size:11px;margin:0 0 8px 0;">STEP ${escapeHtml(drawing.step_number)}</p>` : ""}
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
            onDelete(drawing.id);
          });
          popupContent.querySelector("div")!.appendChild(deleteBtn);

          (shape as L.Layer & { bindPopup: (c: HTMLElement, o: object) => void }).bindPopup(popupContent, { className: "hud-popup", maxWidth: 280 });

          group.addLayer(shape);
        }
      });
    });
  }, [drawings, currentStep, mapInstance, onDelete]);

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
