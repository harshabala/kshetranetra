import { useCallback, useEffect, useRef, useState } from "react";
import type { CreateAnnotation, MapAnnotation } from "@/lib/types";
import { createAnnotation as createAnnotationApi, deleteAnnotation as deleteAnnotationApi, getAnnotations } from "@/lib/api";
import { useAnnotationSync } from "@/hooks/useAnnotationSync";

export function useMapAnnotations(runId: string | null | undefined, currentStep?: number) {
  const [annotations, setAnnotations] = useState<MapAnnotation[]>([]);
  const [annotateMode, setAnnotateModeState] = useState(false);
  const annotateModeRef = useRef(false);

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

  const handleDeleteAnnotation = useCallback((id: string) => {
    // Use WebSocket for real-time broadcast; fall back to REST
    wsDeleteAnnotation(id);
    deleteAnnotationApi(id).catch(() => {});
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

  return {
    annotations,
    annotateMode,
    setAnnotateMode,
    annotateModeRef,
    annotationForm,
    setAnnotationForm,
    formTitle,
    setFormTitle,
    formContent,
    setFormContent,
    formType,
    setFormType,
    activeUsers,
    handleAnnotationSubmit,
    handleDeleteAnnotation
  };
}
