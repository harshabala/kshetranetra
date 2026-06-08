"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ApiMapLayerData, CreateAnnotation, CreateDrawing, EventDetail, ForceMovementUpdate, MapAnnotation, MapDrawing, SimulationEvent } from "@/lib/types";
import type { IntensityLevel, MapState } from "@/lib/wargame";
import { 
  createAnnotation as createAnnotationApi, 
  deleteAnnotation as deleteAnnotationApi, 
  deleteDrawing as deleteDrawingApi, 
  fetchMapLayers, 
  getAnnotations, 
  getDrawings,
  createDrawing as createDrawingApi
} from "@/lib/api";
import AnnotationLayer from "@/components/AnnotationLayer";
import BasesLayer from "@/components/BasesLayer";
import DrawingLayer from "@/components/DrawingLayer";
import GeoSearch from "@/components/GeoSearch";
import HeatmapLayer from "@/components/HeatmapLayer";
import { useAnnotationSync } from "@/hooks/useAnnotationSync";

const SIGNIFICANCE_OPTIONS = ["low", "medium", "high", "critical"] as const;
const DEFAULT_EVENT_TYPES = ["combat", "movement", "diplomatic", "supply", "cyber", "escalation", "naval"] as const;
type EventTypeFilter = string;
type SignificanceFilter = (typeof SIGNIFICANCE_OPTIONS)[number];

interface Props {
  events: EventDetail[];
  center?: [number, number];
  runId?: string | null;
  currentStep?: number;
  allSteps?: SimulationEvent[];
  onStepSelect?: (step: number) => void;
  liveMode?: boolean;
  movementUpdates?: ForceMovementUpdate[];
  /** Wargame scene map — fly-to focus_region and render intensity-coded highlights. */
  wargameMap?: MapState | null;
  /** Simplified map chrome for the turn-based game shell. */
  wargameMode?: boolean;
  /** Increment to replay highlight pulse animation after a new turn. */
  highlightPulseKey?: number;
}

const WARGAME_INTENSITY_COLORS: Record<IntensityLevel, string> = {
  low: "#48afff",
  medium: "#ffbf00",
  high: "#ff4d6d",
  critical: "#ff0000",
};

const WARGAME_INTENSITY_RADIUS: Record<IntensityLevel, number> = {
  low: 6,
  medium: 8,
  high: 10,
  critical: 13,
};

function movementBearingDegrees(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const eventColors: Record<string, string> = {
  combat: "#ff4d6d",
  movement: "#ffe16b",
  diplomatic: "#8da3ff",
  supply: "#ff8e2b",
  naval: "#48afff",
  cyber: "#42f5b6",
  escalation: "#ff4d6d",
};

type ApiLayerToggle = "force_positions" | "supply_lines" | "air_defense_zones";

const apiLayerLabels: Record<ApiLayerToggle, string> = {
  force_positions: "FORCES",
  supply_lines: "SUPPLY LINES",
  air_defense_zones: "AIR DEF ZONES",
};

const forceStatusColor: Record<string, string> = {
  deployed: "#00ff41",
  engaged: "#ffbf00",
  destroyed: "#ff3333",
  moving: "#00e5ff",
};

const supplyStatusColor: Record<string, string> = {
  active: "#00ff41",
  disrupted: "#ffbf00",
  destroyed: "#ff3333",
};

const airDefenseStatusColor: Record<string, string> = {
  active: "#00ff41",
  degraded: "#ffbf00",
  destroyed: "#ff3333",
};

const unitIcons: Record<string, string> = {
  navy: "\u2693",     // anchor
  army: "\u2694",     // swords
  air: "\u2708",      // airplane
  cyber: "\u26a1",    // lightning
  default: "\u25c6",  // diamond
};

function getTacticalTileUrl(): string {
  return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
}

export default function TacticalMap({
  events,
  center = [28.6, 77.2],
  runId,
  currentStep,
  allSteps,
  onStepSelect,
  liveMode = false,
  movementUpdates = [],
  wargameMap = null,
  wargameMode = false,
  highlightPulseKey = 0,
}: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const baseMapLayerRef = useRef<L.TileLayer | null>(null);
  const apiLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const wargameLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const movementLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const movementLayersRef = useRef<Map<string, L.Layer[]>>(new Map());
  const annotateModeRef = useRef(false);
  const [baseView, setBaseView] = useState<"tactical" | "terraink">("tactical");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventTypes, setSelectedEventTypes] = useState<Set<EventTypeFilter>>(
    () => new Set<EventTypeFilter>(DEFAULT_EVENT_TYPES as readonly string[]),
  );
  const [selectedSignificances, setSelectedSignificances] = useState<Set<SignificanceFilter>>(
    () => new Set(SIGNIFICANCE_OPTIONS),
  );
  const actorCount = useMemo(
    () => new Set(events.flatMap((event) => event.actors || [])).size,
    [events],
  );
  const availableEventTypes = useMemo(() => {
    return Array.from(new Set(events.map((event) => event.event_type))).sort();
  }, [events]);
  const filteredEvents = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return events.filter((event) => {
      const matchesType = selectedEventTypes.has(event.event_type);
      const matchesSignificance = selectedSignificances.has(event.significance);

      if (!matchesType || !matchesSignificance) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        event.event_type,
        event.description,
        event.actors.join(" "),
        event.outcome ? JSON.stringify(event.outcome) : "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [events, searchQuery, selectedEventTypes, selectedSignificances]);
  const visibleEventCount = filteredEvents.length;
  const hiddenEventCount = events.length - visibleEventCount;
  const visibleLatestEvent = filteredEvents[filteredEvents.length - 1] || null;

  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [mapReady, setMapReady] = useState<L.Map | null>(null);

  // Bases layer state
  const [basesEnabled, setBasesEnabled] = useState(false);
  const [showNavalBases, setShowNavalBases] = useState(true);
  const [showAirBases, setShowAirBases] = useState(true);

  const [apiLayerData, setApiLayerData] = useState<ApiMapLayerData | null>(null);
  const [visibleApiLayers, setVisibleApiLayers] = useState<Set<ApiLayerToggle>>(
    () => new Set<ApiLayerToggle>(["force_positions", "supply_lines", "air_defense_zones"]),
  );

  // Annotation state
  const [annotations, setAnnotations] = useState<MapAnnotation[]>([]);
  const [annotateMode, setAnnotateModeState] = useState(false);
  const setAnnotateMode = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setAnnotateModeState((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      annotateModeRef.current = next;
      return next;
    });
  }, []);
  const [annotationForm, setAnnotationForm] = useState<{ lat: number; lng: number; screenX: number; screenY: number } | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formType, setFormType] = useState("note");

  // Drawing state
  const [drawings, setDrawings] = useState<MapDrawing[]>([]);
  const [drawMode, setDrawModeState] = useState(false);
  const drawModeRef = useRef(false);
  const setDrawMode = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setDrawModeState((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      drawModeRef.current = next;
      return next;
    });
  }, []);
  type DrawingShape = "polygon" | "polyline" | "rectangle" | "circle";
  const [activeDrawingShape, setActiveDrawingShape] = useState<DrawingShape>("polygon");
  const [drawingPoints, setDrawingPoints] = useState<[number, number][]>([]);
  const drawingPointsRef = useRef<[number, number][]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const isDrawingRef = useRef(false);
  const activeDrawingShapeRef = useRef<DrawingShape>("polygon");
  const [drawingDragStart, setDrawingDragStart] = useState<[number, number] | null>(null);
  const drawingDragStartRef = useRef<[number, number] | null>(null);
  const drawingPreviewRef = useRef<L.Layer | null>(null);
  const [showDrawingForm, setShowDrawingForm] = useState(false);
  const [drawingFormLabel, setDrawingFormLabel] = useState("");
  const [drawingFormColor, setDrawingFormColor] = useState("#00ff41");
  const [pendingDrawingCoords, setPendingDrawingCoords] = useState<number[][] | { center: number[]; radius: number } | null>(null);

  // Geo search state
  const [searchMode, setSearchModeState] = useState(false);
  const searchModeRef = useRef(false);
  const setSearchMode = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setSearchModeState((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      searchModeRef.current = next;
      return next;
    });
  }, []);
  const [geoSearchResults, setGeoSearchResults] = useState<EventDetail[]>([]);
  const handleGeoSearchResults = useCallback((filtered: EventDetail[]) => {
    setGeoSearchResults(filtered);
  }, []);

  const HUD_COLORS = ["#00ff41", "#ff4d6d", "#ffbf00", "#48afff", "#8da3ff", "#42f5b6", "#ff8e2b", "#00e5ff"];

  // Real-time annotation sync via WebSocket
  const {
    sendAnnotation: wsSendAnnotation,
    deleteAnnotation: wsDeleteAnnotation,
    activeUsers,
    setOnAnnotationAdded,
    setOnAnnotationDeleted,
  } = useAnnotationSync(runId || null);

  // Register WebSocket callbacks for live sync
  useEffect(() => {
    setOnAnnotationAdded((annotation: MapAnnotation) => {
      setAnnotations((prev) => {
        // Avoid duplicates
        if (prev.some((a) => a.id === annotation.id)) return prev;
        return [...prev, annotation];
      });
    });
    setOnAnnotationDeleted((id: string) => {
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
    });
  }, [setOnAnnotationAdded, setOnAnnotationDeleted]);

  // Fetch annotations when runId changes
  useEffect(() => {
    if (!runId) {
      setAnnotations([]);
      return;
    }
    let cancelled = false;
    getAnnotations(runId)
      .then((data) => { if (!cancelled) setAnnotations(data); })
      .catch(() => { if (!cancelled) setAnnotations([]); });
    return () => { cancelled = true; };
  }, [runId]);

  // Fetch drawings when runId changes
  useEffect(() => {
    if (!runId) {
      setDrawings([]);
      return;
    }
    let cancelled = false;
    getDrawings(runId)
      .then((data) => { if (!cancelled) setDrawings(data); })
      .catch(() => { if (!cancelled) setDrawings([]); });
    return () => { cancelled = true; };
  }, [runId]);

  const handleDeleteDrawing = useCallback((id: string) => {
    // Remove locally immediately for responsiveness
    setDrawings((prev) => prev.filter((d) => d.id !== id));
    deleteDrawingApi(id).catch(() => {});
  }, []);

  const handleDeleteAnnotation = useCallback((id: string) => {
    // Use WebSocket for real-time broadcast; fall back to REST
    wsDeleteAnnotation(id);
    deleteAnnotationApi(id)
      .catch(() => {});
  }, [wsDeleteAnnotation]);

  const handleAnnotationSubmit = useCallback(() => {
    if (!runId || !annotationForm || !formTitle.trim()) return;
    const data: CreateAnnotation = {
      lat: annotationForm.lat,
      lng: annotationForm.lng,
      title: formTitle.trim(),
      content: formContent.trim(),
      type: formType,
      step_number: currentStep !== undefined ? currentStep : null,
    };
    // Use WebSocket for real-time broadcast; fall back to REST
    wsSendAnnotation(data);
    setAnnotationForm(null);
    setFormTitle("");
    setFormContent("");
    setFormType("note");
  }, [runId, annotationForm, formTitle, formContent, formType, currentStep, wsSendAnnotation]);

  const handleDrawingSubmit = useCallback(() => {
    if (!runId || !pendingDrawingCoords) return;
    const data: CreateDrawing = {
      drawing_type: activeDrawingShapeRef.current,
      coordinates: pendingDrawingCoords,
      label: drawingFormLabel.trim() || null,
      color: drawingFormColor,
      step_number: currentStep !== undefined ? currentStep : null,
    };
    createDrawingApi(runId, data)
      .then((drawing) => {
        setDrawings((prev) => [...prev, drawing]);
      })
      .catch(() => {});
    setShowDrawingForm(false);
    setDrawingFormLabel("");
    setPendingDrawingCoords(null);
  }, [runId, pendingDrawingCoords, drawingFormLabel, drawingFormColor, currentStep]);

  const cancelDrawing = useCallback(() => {
    setDrawingPoints([]);
    drawingPointsRef.current = [];
    setIsDrawing(false);
    isDrawingRef.current = false;
    setDrawingDragStart(null);
    drawingDragStartRef.current = null;
    setShowDrawingForm(false);
    setPendingDrawingCoords(null);
    // Remove preview layer
    if (drawingPreviewRef.current && mapInstance.current) {
      mapInstance.current.removeLayer(drawingPreviewRef.current);
      drawingPreviewRef.current = null;
    }
  }, []);

  // Cleanup preview layer on draw mode toggle
  useEffect(() => {
    if (!drawMode) {
      cancelDrawing();
    }
  }, [drawMode, cancelDrawing]);

  useEffect(() => {
    setSelectedEventTypes((prev) => {
      const next = new Set(prev);
      let changed = false;

      for (const eventType of availableEventTypes) {
        if (!next.has(eventType)) {
          next.add(eventType);
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [availableEventTypes]);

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

  // Initialize map
  useEffect(() => {
    let disposed = false;

    import("leaflet").then((L) => {
      if (!mapRef.current || mapInstance.current || disposed) {
        return;
      }

      const map = L.map(mapRef.current, {
        center,
        zoom: 5,
        zoomControl: false,
        attributionControl: false,
      });

      const startUrl =
        baseView === "terraink"
          ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          : getTacticalTileUrl();

      const tileLayer = L.tileLayer(startUrl, {
        maxZoom: 19,
      }).addTo(map);

      baseMapLayerRef.current = tileLayer;
      apiLayerGroupRef.current = L.layerGroup().addTo(map);
      wargameLayerGroupRef.current = L.layerGroup().addTo(map);
      movementLayerGroupRef.current = L.layerGroup().addTo(map);

      mapInstance.current = map;
      setMapReady(map);

      // Annotation click handler — reads annotateMode from ref
      map.on("click", (e: L.LeafletMouseEvent) => {
        if (drawModeRef.current) {
          const shape = activeDrawingShapeRef.current;
          if (shape === "polygon" || shape === "polyline") {
            const newPoint: [number, number] = [e.latlng.lat, e.latlng.lng];
            const updated = [...drawingPointsRef.current, newPoint];
            drawingPointsRef.current = updated;
            setDrawingPoints(updated);
            setIsDrawing(true);
            isDrawingRef.current = true;

            // Update preview
            if (drawingPreviewRef.current) {
              map.removeLayer(drawingPreviewRef.current);
            }
            const latLngs = updated.map((p) => L.latLng(p[0], p[1]));
            if (shape === "polygon" && latLngs.length >= 2) {
              drawingPreviewRef.current = L.polygon(latLngs, {
                color: "#00ff41",
                weight: 2,
                fillOpacity: 0.1,
                dashArray: "6 4",
              }).addTo(map);
            } else if (shape === "polyline" && latLngs.length >= 1) {
              drawingPreviewRef.current = L.polyline(latLngs, {
                color: "#00ff41",
                weight: 2,
                dashArray: "6 4",
              }).addTo(map);
            }
          }
          return;
        }
        if (searchModeRef.current) return;
        if (!annotateModeRef.current) return;
        const containerPoint = map.latLngToContainerPoint(e.latlng);
        setAnnotationForm({
          lat: e.latlng.lat,
          lng: e.latlng.lng,
          screenX: containerPoint.x,
          screenY: containerPoint.y,
        });
      });

      // Double-click to finish polygon/polyline drawing
      map.on("dblclick", (e: L.LeafletMouseEvent) => {
        if (!drawModeRef.current || !isDrawingRef.current) return;
        e.originalEvent.preventDefault();
        const shape = activeDrawingShapeRef.current;
        if ((shape === "polygon" || shape === "polyline") && drawingPointsRef.current.length >= 2) {
          if (drawingPreviewRef.current) {
            map.removeLayer(drawingPreviewRef.current);
            drawingPreviewRef.current = null;
          }
          setPendingDrawingCoords([...drawingPointsRef.current]);
          setShowDrawingForm(true);
          setIsDrawing(false);
          isDrawingRef.current = false;
          drawingPointsRef.current = [];
          setDrawingPoints([]);
        }
      });

      // Rectangle and circle: mousedown + drag + mouseup
      map.on("mousedown", (e: L.LeafletMouseEvent) => {
        if (!drawModeRef.current) return;
        const shape = activeDrawingShapeRef.current;
        if (shape === "rectangle" || shape === "circle") {
          drawingDragStartRef.current = [e.latlng.lat, e.latlng.lng];
          setDrawingDragStart([e.latlng.lat, e.latlng.lng]);
          map.dragging.disable();
          setIsDrawing(true);
          isDrawingRef.current = true;
        }
      });

      map.on("mousemove", (e: L.LeafletMouseEvent) => {
        if (!drawModeRef.current || !drawingDragStartRef.current) return;
        const shape = activeDrawingShapeRef.current;
        const start = drawingDragStartRef.current;

        if (drawingPreviewRef.current) {
          map.removeLayer(drawingPreviewRef.current);
        }

        if (shape === "rectangle") {
          drawingPreviewRef.current = L.rectangle(
            [[start[0], start[1]], [e.latlng.lat, e.latlng.lng]],
            { color: "#00ff41", weight: 2, fillOpacity: 0.1, dashArray: "6 4" },
          ).addTo(map);
        } else if (shape === "circle") {
          const startLatLng = L.latLng(start[0], start[1]);
          const radius = startLatLng.distanceTo(e.latlng);
          drawingPreviewRef.current = L.circle(start, {
            radius,
            color: "#00ff41",
            weight: 2,
            fillOpacity: 0.1,
            dashArray: "6 4",
          }).addTo(map);
        }
      });

      map.on("mouseup", (e: L.LeafletMouseEvent) => {
        if (!drawModeRef.current || !drawingDragStartRef.current) return;
        const shape = activeDrawingShapeRef.current;
        const start = drawingDragStartRef.current;

        map.dragging.enable();

        if (drawingPreviewRef.current) {
          map.removeLayer(drawingPreviewRef.current);
          drawingPreviewRef.current = null;
        }

        if (shape === "rectangle") {
          const coords: number[][] = [
            [start[0], start[1]],
            [e.latlng.lat, e.latlng.lng],
          ];
          setPendingDrawingCoords(coords);
          setShowDrawingForm(true);
        } else if (shape === "circle") {
          const startLatLng = L.latLng(start[0], start[1]);
          const radius = startLatLng.distanceTo(e.latlng);
          if (radius > 100) {
            setPendingDrawingCoords({ center: [start[0], start[1]], radius });
            setShowDrawingForm(true);
          }
        }

        drawingDragStartRef.current = null;
        setDrawingDragStart(null);
        setIsDrawing(false);
        isDrawingRef.current = false;
        drawingPointsRef.current = [];
        setDrawingPoints([]);
      });
    });

    return () => {
      disposed = true;
      mapInstance.current?.remove();
      mapInstance.current = null;
      apiLayerGroupRef.current = null;
      wargameLayerGroupRef.current = null;
      movementLayerGroupRef.current = null;
      movementLayersRef.current.clear();
      baseMapLayerRef.current = null;
      setMapReady(null);
    };
  }, [center]); // Only re-init if center changes drastically (or unmounts).

  // Toggle base map layer dynamically
  useEffect(() => {
    if (baseMapLayerRef.current) {
      if (baseView === "terraink") {
        baseMapLayerRef.current.setUrl("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}");
      } else {
        baseMapLayerRef.current.setUrl(getTacticalTileUrl());
      }
    }
  }, [baseView]);

  // Render event markers and derived layers (existing logic)
  useEffect(() => {
    import("leaflet").then((L) => {
      const map = mapInstance.current;
      if (!map) {
        return;
      }

      // Remove existing event markers and derived layers (but not api/movement layer groups)
      map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker || layer instanceof L.Polyline) {
          if (apiLayerGroupRef.current?.hasLayer(layer)) {
            return;
          }
          if (movementLayerGroupRef.current?.hasLayer(layer)) {
            return;
          }
          map.removeLayer(layer);
        }
      });

      const coordinates = filteredEvents
        .filter((event) => event.location)
        .map((event) => [event.location!.lat, event.location!.lng] as [number, number]);

      filteredEvents.forEach((event, index) => {
        if (!event.location) {
          return;
        }

        const color = eventColors[event.event_type] || "#888";
        const marker = L.circleMarker([event.location.lat, event.location.lng], {
          radius: event.significance === "critical" ? 11 : event.significance === "high" ? 8 : 6,
          fillColor: color,
          fillOpacity: 0.84,
          color,
          weight: 1.2,
        }).addTo(map);

        marker.bindPopup(
          `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:8px 10px;font-family:'Space Mono',monospace;font-size:11px;">
            <strong style="color:${color};display:block;margin-bottom:6px;">${event.event_type.toUpperCase()}</strong>
            ${event.description}
          </div>`,
          { className: "hud-popup" },
        );

        if (index > 0) {
          const previous = filteredEvents[index - 1];
          if (previous.location) {
            L.polyline(
              [
                [previous.location.lat, previous.location.lng],
                [event.location.lat, event.location.lng],
              ],
              {
                color: "rgba(72,175,255,0.55)",
                weight: 1,
                dashArray: "6 10",
              },
            ).addTo(map);
          }
        }
      });

      if (!wargameMap && coordinates.length > 1) {
        map.fitBounds(coordinates, { padding: [48, 48], maxZoom: 6 });
      } else if (!wargameMap && coordinates.length === 1) {
        map.setView(coordinates[0], 6);
      }
    });
  }, [filteredEvents, wargameMap]);

  // Wargame highlights + fly-to focus region
  useEffect(() => {
    import("leaflet").then((L) => {
      const layerGroup = wargameLayerGroupRef.current;
      const map = mapInstance.current;
      if (!layerGroup || !map) {
        return;
      }

      layerGroup.clearLayers();

      if (!wargameMap) {
        return;
      }

      const coords = wargameMap.highlights
        .filter((h) => Array.isArray(h.coords) && h.coords.length === 2)
        .map((h) => [h.coords[0], h.coords[1]] as [number, number]);

      wargameMap.highlights.forEach((highlight) => {
        if (!highlight.coords || highlight.coords.length !== 2) {
          return;
        }

        const intensity = (highlight.intensity || "medium") as IntensityLevel;
        const color = WARGAME_INTENSITY_COLORS[intensity] || WARGAME_INTENSITY_COLORS.medium;
        const radius = WARGAME_INTENSITY_RADIUS[intensity] || 8;

        const pulseClass =
          highlightPulseKey > 0
            ? "wargame-highlight-pulse"
            : intensity === "critical"
              ? "wargame-highlight-critical"
              : undefined;

        const marker = L.circleMarker([highlight.coords[0], highlight.coords[1]], {
          radius,
          fillColor: color,
          fillOpacity: intensity === "critical" ? 0.95 : 0.82,
          color,
          weight: intensity === "critical" ? 2.4 : 1.6,
          className: pulseClass,
        });

        marker.bindTooltip(
          `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:8px 10px;font-family:'Space Mono',monospace;font-size:10px;max-width:220px;">
            <strong style="color:${color};display:block;margin-bottom:4px;">${highlight.label || highlight.region}</strong>
            <span style="color:#94a3b8;font-size:9px;text-transform:uppercase;">${highlight.region} · ${intensity}</span>
            <p style="margin:6px 0 0;color:#cbd5e1;font-size:9px;line-height:1.4;">${highlight.why}</p>
          </div>`,
          { className: "hud-tooltip", direction: "top", sticky: true },
        );

        layerGroup.addLayer(marker);
      });

      if (coords.length > 1) {
        map.flyToBounds(coords, { padding: [56, 56], maxZoom: 7, duration: 1.2 });
      } else if (coords.length === 1) {
        map.flyTo(coords[0], 7, { duration: 1.2 });
      }
    });
  }, [highlightPulseKey, wargameMap]);

  // Render API map layers (force positions, supply lines, air defense zones)
  useEffect(() => {
    import("leaflet").then((L) => {
      const layerGroup = apiLayerGroupRef.current;
      if (!layerGroup) {
        return;
      }

      // Clear previous API layers
      layerGroup.clearLayers();

      if (!apiLayerData) {
        return;
      }

      // Render ForcePosition markers
      if (visibleApiLayers.has("force_positions")) {
        apiLayerData.force_positions.forEach((fp) => {
          const color = forceStatusColor[fp.status] || "#888";
          const icon = unitIcons[fp.unit_type] || unitIcons.default;
          const size = Math.round(18 + fp.strength * 22); // 18-40px based on strength

          const divIcon = L.divIcon({
            className: "force-position-icon",
            html: `<div style="
              display:flex;align-items:center;justify-content:center;
              width:${size}px;height:${size}px;
              border:2px solid ${color};
              background:rgba(6,10,22,0.8);
              color:${color};
              font-size:${Math.round(size * 0.5)}px;
              cursor:pointer;
            ">${icon}</div>`,
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          });

          const marker = L.marker([fp.latitude, fp.longitude], { icon: divIcon });

          marker.bindTooltip(
            `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:6px 8px;font-family:'Space Mono',monospace;font-size:10px;border:1px solid ${color}44;">
              <strong style="color:${color};">${fp.label}</strong><br/>
              <span style="color:#888;">${fp.unit_type.toUpperCase()} | STR: ${Math.round(fp.strength * 100)}% | ${fp.status.toUpperCase()}</span>
            </div>`,
            { className: "hud-tooltip", direction: "top", offset: [0, -size / 2] },
          );

          layerGroup.addLayer(marker);
        });
      }

      // Render SupplyLine polylines
      if (visibleApiLayers.has("supply_lines")) {
        apiLayerData.supply_lines.forEach((sl) => {
          const color = supplyStatusColor[sl.status] || "#888";

          const polyline = L.polyline(
            [
              [sl.from_lat, sl.from_lng],
              [sl.to_lat, sl.to_lng],
            ],
            {
              color,
              weight: 2,
              dashArray: "8 6",
              opacity: 0.8,
            },
          );

          polyline.bindTooltip(
            `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:6px 8px;font-family:'Space Mono',monospace;font-size:10px;border:1px solid ${color}44;">
              <strong style="color:${color};">${sl.label}</strong><br/>
              <span style="color:#888;">${sl.route_type.toUpperCase()} | ${sl.status.toUpperCase()}</span>
            </div>`,
            { className: "hud-tooltip", sticky: true },
          );

          layerGroup.addLayer(polyline);
        });
      }

      // Render AirDefenseZone circles
      if (visibleApiLayers.has("air_defense_zones")) {
        apiLayerData.air_defense_zones.forEach((adz) => {
          const color = airDefenseStatusColor[adz.status] || "#888";

          const circle = L.circle([adz.center_lat, adz.center_lng], {
            radius: adz.radius_km * 1000, // km to meters
            color,
            fillColor: color,
            fillOpacity: 0.08,
            weight: 1.5,
            dashArray: "4 4",
          });

          circle.bindTooltip(
            `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:6px 8px;font-family:'Space Mono',monospace;font-size:10px;border:1px solid ${color}44;">
              <strong style="color:${color};">${adz.system_name}</strong><br/>
              <span style="color:#888;">RADIUS: ${adz.radius_km}km | ${adz.status.toUpperCase()}</span>
            </div>`,
            { className: "hud-tooltip", sticky: true },
          );

          layerGroup.addLayer(circle);
        });
      }
    });
  }, [apiLayerData, visibleApiLayers]);

  // Live force movement animation layer
  useEffect(() => {
    if (!liveMode) {
      movementLayerGroupRef.current?.clearLayers();
      movementLayersRef.current.clear();
      return;
    }

    import("leaflet").then((L) => {
      const layerGroup = movementLayerGroupRef.current;
      if (!layerGroup) {
        return;
      }

      const activeIds = new Set(movementUpdates.map((movement) => movement.id));

      for (const [movementId, layers] of movementLayersRef.current) {
        if (activeIds.has(movementId)) {
          continue;
        }
        for (const layer of layers) {
          layerGroup.removeLayer(layer);
        }
        movementLayersRef.current.delete(movementId);
      }

      for (const movement of movementUpdates) {
        if (movementLayersRef.current.has(movement.id)) {
          continue;
        }

        const color = eventColors.movement;
        const polyline = L.polyline(
          [
            [movement.from.lat, movement.from.lng],
            [movement.to.lat, movement.to.lng],
          ],
          {
            color,
            weight: 3,
            opacity: 0.92,
            dashArray: "10 14",
            lineCap: "round",
            className: "kn-force-movement-line",
          },
        );

        polyline.bindTooltip(
          `<div style="color:#e6edf8;background:rgba(10,16,31,0.94);padding:6px 8px;font-family:'Space Mono',monospace;font-size:10px;border:1px solid ${color}44;">
            <strong style="color:${color};">FORCE MOVEMENT</strong><br/>
            <span style="color:#888;">${movement.description || "Unit repositioning"}</span>
          </div>`,
          { className: "hud-tooltip", sticky: true },
        );

        const bearing = movementBearingDegrees(movement.from, movement.to);
        const arrowMarker = L.marker([movement.to.lat, movement.to.lng], {
          icon: L.divIcon({
            className: "kn-force-movement-arrowhead",
            html: `<div style="transform:rotate(${bearing}deg);color:${color};font-size:14px;line-height:1;text-shadow:0 0 6px ${color};">▲</div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
          interactive: false,
        });

        layerGroup.addLayer(polyline);
        layerGroup.addLayer(arrowMarker);
        movementLayersRef.current.set(movement.id, [polyline, arrowMarker]);
      }
    });
  }, [liveMode, movementUpdates]);

  const toggleApiLayer = useCallback((layer: ApiLayerToggle) => {
    setVisibleApiLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layer)) {
        next.delete(layer);
      } else {
        next.add(layer);
      }
      return next;
    });
  }, []);

  const hasApiData = apiLayerData && (
    apiLayerData.force_positions.length > 0 ||
    apiLayerData.supply_lines.length > 0 ||
    apiLayerData.air_defense_zones.length > 0
  );

  const toggleEventType = useCallback((eventType: EventTypeFilter) => {
    setSelectedEventTypes((prev) => {
      const next = new Set(prev);
      if (next.has(eventType)) {
        next.delete(eventType);
      } else {
        next.add(eventType);
      }
      return next;
    });
  }, []);

  const toggleSignificance = useCallback((significance: SignificanceFilter) => {
    setSelectedSignificances((prev) => {
      const next = new Set(prev);
      if (next.has(significance)) {
        next.delete(significance);
      } else {
        next.add(significance);
      }
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedEventTypes(new Set(availableEventTypes));
    setSelectedSignificances(new Set(SIGNIFICANCE_OPTIONS));
  }, [availableEventTypes]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mapRef} className="h-full w-full" />

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-6 border border-kn-info/10" />
        <div className="absolute inset-10 border border-white/[0.03]" />
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-info/20 to-transparent" />
        <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-kn-info/20 to-transparent" />
      </div>

      {wargameMode && wargameMap ? (
        <div className="pointer-events-none absolute left-4 top-4 border border-hairline bg-[rgba(6,10,22,0.82)] px-3 py-2 backdrop-blur-md">
          <p className="font-mono text-[8px] tracking-caption-mono-sm text-kn-info uppercase">Theater focus</p>
          <p className="mt-1 font-mono text-[10px] text-ink">{wargameMap.focus_region}</p>
          <p className="mt-1 font-mono text-[8px] text-body-mid">
            {wargameMap.highlights.length} highlight{wargameMap.highlights.length === 1 ? '' : 's'}
          </p>
        </div>
      ) : null}

      {!wargameMode ? (
      <>
      <div className="pointer-events-auto absolute left-5 top-5 w-[min(92vw,24rem)] border border-hairline bg-[rgba(6,10,22,0.78)] px-4 py-4 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="hud-kicker text-kn-info">Tactical Overlay</p>
            <p className="mt-2 text-sm text-body">Search and filter the visible event stream without leaving the map.</p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="border border-hairline px-2.5 py-1 font-mono text-[9px] tracking-caption-mono-sm text-body transition hover:border-kn-info/30 hover:text-kn-info"
          >
            RESET
          </button>
        </div>

        <label className="mt-4 block">
          <span className="font-mono text-[9px] tracking-caption-mono-sm text-body-mid">SEARCH EVENTS</span>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type actors, locations, or keywords..."
            className="mt-2 w-full border border-hairline bg-canvas/25 px-3 py-2 text-sm text-body outline-none placeholder:text-body-mid focus:border-kn-info/30"
          />
        </label>

        <div className="mt-4">
          <p className="font-mono text-[9px] tracking-caption-mono-sm text-body-mid">EVENT TYPES</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {availableEventTypes.map((eventType) => {
              const active = selectedEventTypes.has(eventType);
              return (
                <button
                  key={eventType}
                  type="button"
                  onClick={() => toggleEventType(eventType)}
                  className={`border px-2.5 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ active ? "border-kn-info/30 bg-kn-info/10 text-kn-info" : "border-hairline text-body-mid" }`}
                >
                  {eventType}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <p className="font-mono text-[9px] tracking-caption-mono-sm text-body-mid">SIGNIFICANCE</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SIGNIFICANCE_OPTIONS.map((significance) => {
              const active = selectedSignificances.has(significance);
              return (
                <button
                  key={significance}
                  type="button"
                  onClick={() => toggleSignificance(significance)}
                  className={`border px-2.5 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ active ? "border-kn-warning/30 bg-kn-warning/10 text-kn-warning" : "border-hairline text-body-mid" }`}
                >
                  {significance}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="font-mono text-[9px] tracking-caption-mono-sm text-body-mid">
            SHOWING {visibleEventCount}/{events.length} EVENTS
          </p>
          {hiddenEventCount > 0 ? (
            <p className="font-mono text-[9px] tracking-caption-mono-sm text-kn-warning">
              {hiddenEventCount} HIDDEN
            </p>
          ) : (
            <p className="font-mono text-[9px] tracking-caption-mono-sm text-kn-friendly">
              ALL VISIBLE
            </p>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute right-5 top-5 border border-hairline bg-[rgba(6,10,22,0.74)] px-4 py-4 backdrop-blur-md">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid">EVENTS</p>
            <p className="mt-2 text-lg text-kn-highlight">{events.length}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid">ACTORS</p>
            <p className="mt-2 text-lg text-kn-friendly">{actorCount}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid">LATEST</p>
            <p className="mt-2 text-lg text-kn-hostile">{visibleLatestEvent?.event_type?.slice(0, 3).toUpperCase() || "N/A"}</p>
          </div>
        </div>
      </div>

      {/* API Layer Toggle Panel */}
      {hasApiData ? (
        <div className="pointer-events-auto absolute right-5 top-[120px] border border-hairline bg-[rgba(6,10,22,0.82)] px-3 py-3 backdrop-blur-md">
          <p className="mb-2 font-mono text-[8px] tracking-caption-mono-sm text-body-mid">INTEL LAYERS</p>
          {(Object.keys(apiLayerLabels) as ApiLayerToggle[]).map((key) => {
            const active = visibleApiLayers.has(key);
            const count =
              key === "force_positions"
                ? apiLayerData!.force_positions.length
                : key === "supply_lines"
                  ? apiLayerData!.supply_lines.length
                  : apiLayerData!.air_defense_zones.length;

            if (count === 0) return null;

            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleApiLayer(key)}
                className={`mb-1 flex w-full items-center gap-2 px-2 py-1 text-left font-mono text-[9px] tracking-caption-mono-sm transition ${ active ? "bg-white/5 text-kn-info" : "text-body-mid hover:text-body" }`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 ${ active ? "bg-kn-info" : "bg-canvas-mid" }`}
                />
                {apiLayerLabels[key]}
                <span className="ml-auto text-[8px] text-body-mid">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Heatmap & Annotate Toggles – positioned below stats panel or intel layers */}
      <div className={`pointer-events-auto absolute right-5 border border-hairline bg-[rgba(6,10,22,0.82)] px-3 py-2.5 backdrop-blur-md ${hasApiData ? "top-[240px]" : "top-[120px]"}`}>
        <button
          type="button"
          onClick={() => setHeatmapEnabled((prev) => !prev)}
          className={`flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ heatmapEnabled ? "bg-white/5 text-kn-friendly" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ heatmapEnabled ? "bg-kn-friendly" : "bg-canvas-mid" }`}
          />
          HEATMAP
        </button>
        <button
          type="button"
          onClick={() => { setAnnotateMode((prev) => !prev); setAnnotationForm(null); setDrawMode(false); setSearchMode(false); }}
          className={`mt-1 flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ annotateMode ? "bg-white/5 text-kn-warning" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ annotateMode ? "bg-kn-warning" : "bg-canvas-mid" }`}
          />
          ANNOTATE
          {activeUsers > 1 ? (
            <span className="ml-1 border border-kn-friendly/30 bg-kn-friendly/10 px-1.5 py-0.5 text-[7px] tracking-caption-mono-sm text-kn-friendly">
              {activeUsers} ONLINE
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => { setDrawMode((prev) => !prev); setAnnotateMode(false); setAnnotationForm(null); setSearchMode(false); }}
          className={`mt-1 flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ drawMode ? "bg-white/5 text-kn-info" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ drawMode ? "bg-kn-info" : "bg-canvas-mid" }`}
          />
          DRAW
        </button>
        <button
          type="button"
          onClick={() => { setSearchMode((prev) => !prev); setAnnotateMode(false); setAnnotationForm(null); setDrawMode(false); }}
          className={`mt-1 flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ searchMode ? "bg-white/5 text-kn-highlight" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ searchMode ? "bg-kn-highlight" : "bg-canvas-mid" }`}
          />
          SEARCH
        </button>
        <button
          type="button"
          onClick={() => setBasesEnabled((prev) => !prev)}
          className={`mt-1 flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ basesEnabled ? "bg-white/5 text-kn-info" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ basesEnabled ? "bg-kn-info" : "bg-canvas-mid" }`}
          />
          BASES
        </button>
        {basesEnabled && (
          <div className="ml-4 mt-0.5 space-y-0.5">
            <button
              type="button"
              onClick={() => setShowNavalBases((prev) => !prev)}
              className={`flex items-center gap-2 px-2 py-0.5 font-mono text-[8px] tracking-caption-mono-sm transition ${ showNavalBases ? "text-accent-breeze" : "text-body-mid hover:text-body" }`}
            >
              <span
                className={`inline-block h-1 w-1 ${showNavalBases ? "bg-accent-breeze" : "bg-canvas-mid"}`}
              />
              NAVAL
            </button>
            <button
              type="button"
              onClick={() => setShowAirBases((prev) => !prev)}
              className={`flex items-center gap-2 px-2 py-0.5 font-mono text-[8px] tracking-caption-mono-sm transition ${ showAirBases ? "text-hostile" : "text-body-mid hover:text-body" }`}
            >
              <span
                className={`inline-block h-1 w-1 ${showAirBases ? "bg-hostile" : "bg-canvas-mid"}`}
              />
              AIR
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setBaseView((prev) => (prev === "tactical" ? "terraink" : "tactical"))}
          className={`mt-1 flex items-center gap-2 px-2 py-1 font-mono text-[9px] tracking-caption-mono-sm transition ${ baseView === "terraink" ? "bg-white/5 text-kn-info" : "text-body-mid hover:text-body" }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 transition ${ baseView === "terraink" ? "bg-kn-info" : "bg-canvas-mid" }`}
          />
          {baseView === "terraink" ? "TERRAINK.APP (ON)" : "TERRAINK.APP (OFF)"}
        </button>
      </div>
      </>
      ) : null}

      {/* Heatmap Overlay */}
      {heatmapEnabled && (
        <HeatmapLayer
          events={filteredEvents}
          mapInstance={mapReady}
          currentStep={currentStep}
        />
      )}

      {/* Military Bases Layer */}
      {basesEnabled && (
        <BasesLayer
          mapInstance={mapReady}
          showNaval={showNavalBases}
          showAir={showAirBases}
        />
      )}

      {!wargameMode ? (
      <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
        <div className="border border-hairline bg-[rgba(6,10,22,0.74)] px-4 py-3 backdrop-blur-md">
          <p className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid">LATEST EVENT</p>
          <p className="mt-2 max-w-xl text-sm text-body">
            {visibleLatestEvent?.description || "Awaiting matching event stream..."}
          </p>
        </div>

        <div className="hidden h-28 w-28 items-center justify-center border border-kn-info/20 bg-[rgba(6,10,22,0.65)] md:flex">
          <div className="hud-reticle h-20 w-20">
            <div className="absolute inset-[42%] bg-kn-highlight/70 animate-kn-pulse" />
          </div>
        </div>
      </div>
      ) : null}

      {!wargameMode && events.length > 0 && visibleEventCount === 0 ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="border border-kn-warning/20 bg-[rgba(6,10,22,0.84)] px-5 py-4 text-center backdrop-blur-md">
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-kn-warning">NO MATCHING EVENTS</p>
            <p className="mt-2 text-sm text-body">Adjust the search query or re-enable event types and significance levels.</p>
          </div>
        </div>
      ) : null}

      {/* Annotation Layer */}
      {annotations.length > 0 ? (
        <AnnotationLayer
          annotations={annotations}
          currentStep={currentStep}
          mapInstance={mapReady}
          onDelete={handleDeleteAnnotation}
        />
      ) : null}

      {/* Annotate mode indicator */}
      {annotateMode ? (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="border border-kn-warning/40 bg-[rgba(6,10,22,0.6)] px-4 py-2 backdrop-blur-sm">
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-kn-warning animate-pulse">
              CLICK MAP TO PLACE ANNOTATION
            </p>
          </div>
        </div>
      ) : null}

      {/* Drawing Layer */}
      {drawings.length > 0 ? (
        <DrawingLayer
          drawings={drawings}
          currentStep={currentStep}
          mapInstance={mapReady}
          onDelete={handleDeleteDrawing}
        />
      ) : null}

      {/* Draw mode toolbar */}
      {drawMode ? (
        <div className="pointer-events-auto absolute left-5 bottom-24 border border-kn-info/30 bg-[rgba(6,10,22,0.92)] px-3 py-3 backdrop-blur-md">
          <p className="mb-2 font-mono text-[8px] tracking-caption-mono-sm text-kn-info">DRAW SHAPES</p>
          <div className="flex gap-1">
            {([
              { key: "polygon" as const, label: "POLY", icon: "\u25B3" },
              { key: "polyline" as const, label: "LINE", icon: "\u2014" },
              { key: "rectangle" as const, label: "RECT", icon: "\u25A1" },
              { key: "circle" as const, label: "CIRC", icon: "\u25CB" },
            ]).map(({ key, label, icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => { setActiveDrawingShape(key); activeDrawingShapeRef.current = key; cancelDrawing(); }}
                className={`flex flex-col items-center border px-2.5 py-1.5 font-mono text-[9px] tracking-caption-mono-sm transition ${ activeDrawingShape === key ? "border-kn-info/40 bg-kn-info/15 text-kn-info" : "border-hairline text-body-mid hover:text-body" }`}
              >
                <span className="text-base mb-0.5">{icon}</span>
                <span className="text-[7px]">{label}</span>
              </button>
            ))}
          </div>
          {isDrawing && (activeDrawingShape === "polygon" || activeDrawingShape === "polyline") ? (
            <p className="mt-2 font-mono text-[8px] tracking-caption-mono-sm text-body">
              {drawingPoints.length} POINTS &middot; DBL-CLICK TO FINISH
            </p>
          ) : null}
          {isDrawing && (activeDrawingShape === "rectangle" || activeDrawingShape === "circle") ? (
            <p className="mt-2 font-mono text-[8px] tracking-caption-mono-sm text-body">
              DRAG TO DRAW
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Draw mode indicator */}
      {drawMode && !showDrawingForm && !isDrawing ? (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="border border-kn-info/40 bg-[rgba(6,10,22,0.6)] px-4 py-2 backdrop-blur-sm">
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-kn-info animate-pulse">
              {activeDrawingShape === "polygon" || activeDrawingShape === "polyline"
                ? "CLICK TO PLACE POINTS"
                : "CLICK AND DRAG TO DRAW"}
            </p>
          </div>
        </div>
      ) : null}

      {/* Drawing form overlay */}
      {showDrawingForm && pendingDrawingCoords ? (
        <div className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1000]">
          <div className="w-[280px] border border-kn-info/30 bg-[rgba(6,10,22,0.94)] px-4 py-3 backdrop-blur-md">
            <p className="mb-3 font-mono text-[9px] tracking-caption-mono-sm text-kn-info">NEW DRAWING</p>
            <input
              type="text"
              placeholder="Label (optional)..."
              value={drawingFormLabel}
              onChange={(e) => setDrawingFormLabel(e.target.value)}
              className="mb-2 w-full border border-hairline bg-canvas-soft/30 px-3 py-1.5 font-mono text-xs text-body outline-none placeholder:text-body-mid focus:border-kn-info/40"
              autoFocus
            />
            <div className="mb-3">
              <p className="mb-1.5 font-mono text-[8px] tracking-caption-mono-sm text-body-mid">COLOR</p>
              <div className="flex gap-1.5 flex-wrap">
                {HUD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDrawingFormColor(c)}
                    className={`h-6 w-6 border-2 transition ${ drawingFormColor === c ? "border-white scale-110" : "border-transparent hover:border-white/30" }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDrawingSubmit}
                className="flex-1 border border-kn-info/30 bg-kn-info/10 py-1.5 font-mono text-[9px] tracking-caption-mono-sm text-kn-info transition hover:bg-kn-info/20"
              >
                SAVE
              </button>
              <button
                type="button"
                onClick={cancelDrawing}
                className="flex-1 border border-hairline py-1.5 font-mono text-[9px] tracking-caption-mono-sm text-body transition hover:text-body"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Geo Search */}
      {searchMode ? (
        <GeoSearch
          events={filteredEvents}
          mapInstance={mapReady}
          onResultsFound={handleGeoSearchResults}
          onStepSelect={onStepSelect}
          allSteps={allSteps}
        />
      ) : null}

      {/* Search mode indicator */}
      {searchMode && geoSearchResults.length === 0 ? (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="border border-kn-highlight/40 bg-[rgba(6,10,22,0.6)] px-4 py-2 backdrop-blur-sm">
            <p className="font-mono text-[10px] tracking-caption-mono-sm text-kn-highlight animate-pulse">
              CLICK MAP TO SET SEARCH POINT
            </p>
          </div>
        </div>
      ) : null}

      {/* Annotation creation form overlay */}
      {annotationForm ? (
        <div
          className="pointer-events-auto absolute z-[1000]"
          style={{ left: Math.min(annotationForm.screenX, (mapRef.current?.offsetWidth || 800) - 280), top: Math.min(annotationForm.screenY, (mapRef.current?.offsetHeight || 600) - 320) }}
        >
          <div className="w-[260px] border border-kn-friendly/30 bg-[rgba(6,10,22,0.94)] px-4 py-3 backdrop-blur-md">
            <p className="mb-3 font-mono text-[9px] tracking-caption-mono-sm text-kn-friendly">NEW ANNOTATION</p>
            <input
              type="text"
              placeholder="Title..."
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="mb-2 w-full border border-hairline bg-canvas-soft/30 px-3 py-1.5 font-mono text-xs text-body outline-none placeholder:text-body-mid focus:border-kn-friendly/40"
              autoFocus
            />
            <textarea
              placeholder="Note content..."
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              rows={3}
              className="mb-2 w-full border border-hairline bg-canvas-soft/30 px-3 py-1.5 font-mono text-xs text-body outline-none placeholder:text-body-mid focus:border-kn-friendly/40 resize-none"
            />
            <select
              value={formType}
              onChange={(e) => setFormType(e.target.value)}
              className="mb-3 w-full border border-hairline bg-canvas-soft/30 px-3 py-1.5 font-mono text-[10px] text-body outline-none focus:border-kn-friendly/40"
            >
              <option value="note">NOTE</option>
              <option value="warning">WARNING</option>
              <option value="objective">OBJECTIVE</option>
              <option value="observation">OBSERVATION</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAnnotationSubmit}
                disabled={!formTitle.trim()}
                className="flex-1 border border-kn-friendly/30 bg-kn-friendly/10 py-1.5 font-mono text-[9px] tracking-caption-mono-sm text-kn-friendly transition hover:bg-kn-friendly/20 disabled:border-hairline disabled:text-body-mid disabled:bg-transparent"
              >
                PLACE
              </button>
              <button
                type="button"
                onClick={() => { setAnnotationForm(null); setFormTitle(""); setFormContent(""); setFormType("note"); }}
                className="flex-1 border border-hairline py-1.5 font-mono text-[9px] tracking-caption-mono-sm text-body transition hover:text-body"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
