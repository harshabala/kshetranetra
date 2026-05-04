"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CreateAnnotation, MapAnnotation } from "@/lib/types";
import { AuthManager } from "@/lib/auth";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const RECONNECT_DELAY_MS = 3000;

interface AnnotationSyncMessage {
  type: "annotation_added" | "annotation_deleted" | "user_joined" | "user_left" | "error";
  annotation?: MapAnnotation;
  annotation_id?: string;
  count?: number;
  message?: string;
}

export function useAnnotationSync(runId: string | null) {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeUsers, setActiveUsers] = useState(0);
  const onAnnotationAdded = useRef<((a: MapAnnotation) => void) | null>(null);
  const onAnnotationDeleted = useRef<((id: string) => void) | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback((rid: string) => {
    if (!mountedRef.current) return;

    const token = AuthManager.getToken();
    if (!token) {
      console.error("No auth token for WebSocket connection");
      return;
    }

    const socket = new WebSocket(`${WS_URL}/ws/annotations/${rid}?token=${encodeURIComponent(token)}`);
    ws.current = socket;

    socket.onopen = () => {
      // Connected -- server will send user_joined with count
    };

    socket.onmessage = (event) => {
      try {
        const msg: AnnotationSyncMessage = JSON.parse(event.data);

        switch (msg.type) {
          case "annotation_added":
            if (msg.annotation) {
              onAnnotationAdded.current?.(msg.annotation);
            }
            break;
          case "annotation_deleted":
            if (msg.annotation_id) {
              onAnnotationDeleted.current?.(msg.annotation_id);
            }
            break;
          case "user_joined":
          case "user_left":
            if (typeof msg.count === "number") {
              setActiveUsers(msg.count);
            }
            break;
        }
      } catch {
        // ignore parse errors
      }
    };

    socket.onclose = () => {
      ws.current = null;
      if (mountedRef.current) {
        // Auto-reconnect
        reconnectTimer.current = setTimeout(() => {
          connect(rid);
        }, RECONNECT_DELAY_MS);
      }
    };

    socket.onerror = () => {
      // onclose will fire after onerror, triggering reconnect
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    if (!runId) {
      setActiveUsers(0);
      return;
    }

    connect(runId);

    return () => {
      mountedRef.current = false;
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
      if (ws.current) {
        ws.current.close();
        ws.current = null;
      }
    };
  }, [runId, connect]);

  const sendAnnotation = useCallback((data: CreateAnnotation) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "add_annotation", data }));
    }
  }, []);

  const deleteAnnotation = useCallback((annotationId: string) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "delete_annotation", annotation_id: annotationId }));
    }
  }, []);

  const setOnAnnotationAdded = useCallback((cb: (a: MapAnnotation) => void) => {
    onAnnotationAdded.current = cb;
  }, []);

  const setOnAnnotationDeleted = useCallback((cb: (id: string) => void) => {
    onAnnotationDeleted.current = cb;
  }, []);

  return {
    sendAnnotation,
    deleteAnnotation,
    activeUsers,
    setOnAnnotationAdded,
    setOnAnnotationDeleted,
  };
}
