import { useCallback, useEffect, useRef, useState } from "react";
import type { CreateDrawing, MapDrawing } from "@/lib/types";
import { createDrawing as createDrawingApi, deleteDrawing as deleteDrawingApi, getDrawings } from "@/lib/api";

export type DrawingShape = "polygon" | "polyline" | "rectangle" | "circle";

export function useMapDrawing(runId: string | null | undefined, currentStep?: number, mapInstance?: React.MutableRefObject<L.Map | null>) {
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

  const [activeDrawingShape, setActiveDrawingShapeState] = useState<DrawingShape>("polygon");
  const activeDrawingShapeRef = useRef<DrawingShape>("polygon");

  const setActiveDrawingShape = useCallback((val: DrawingShape | ((prev: DrawingShape) => DrawingShape)) => {
    setActiveDrawingShapeState((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      activeDrawingShapeRef.current = next;
      return next;
    });
  }, []);

  const [drawingPoints, setDrawingPoints] = useState<[number, number][]>([]);
  const drawingPointsRef = useRef<[number, number][]>([]);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const isDrawingRef = useRef(false);
  
  const [drawingDragStart, setDrawingDragStart] = useState<[number, number] | null>(null);
  const drawingDragStartRef = useRef<[number, number] | null>(null);
  
  const drawingPreviewRef = useRef<L.Layer | null>(null);
  
  const [showDrawingForm, setShowDrawingForm] = useState(false);
  const [drawingFormLabel, setDrawingFormLabel] = useState("");
  const [drawingFormColor, setDrawingFormColor] = useState("#00ff41");
  const [pendingDrawingCoords, setPendingDrawingCoords] = useState<number[][] | { center: number[]; radius: number } | null>(null);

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
    if (drawingPreviewRef.current && mapInstance?.current) {
      mapInstance.current.removeLayer(drawingPreviewRef.current);
      drawingPreviewRef.current = null;
    }
  }, [mapInstance]);

  // Cleanup preview layer on draw mode toggle
  useEffect(() => {
    if (!drawMode) {
      cancelDrawing();
    }
  }, [drawMode, cancelDrawing]);

  return {
    drawings,
    drawMode,
    setDrawMode,
    drawModeRef,
    activeDrawingShape,
    setActiveDrawingShape,
    activeDrawingShapeRef,
    drawingPoints,
    setDrawingPoints,
    drawingPointsRef,
    isDrawing,
    setIsDrawing,
    isDrawingRef,
    drawingDragStart,
    setDrawingDragStart,
    drawingDragStartRef,
    drawingPreviewRef,
    showDrawingForm,
    setShowDrawingForm,
    drawingFormLabel,
    setDrawingFormLabel,
    drawingFormColor,
    setDrawingFormColor,
    pendingDrawingCoords,
    setPendingDrawingCoords,
    handleDrawingSubmit,
    handleDeleteDrawing,
    cancelDrawing
  };
}
