"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastAction {
  label: string;
  onClick: () => void;
  dismissOnClick?: boolean;
}

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  duration?: number;
  persistent?: boolean;
  action?: ToastAction;
}

export interface Toast extends ToastInput {
  id: string;
  createdAt: number;
}

interface ToastContextValue {
  toasts: Toast[];
  pushToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
  info: (toast: Omit<ToastInput, "tone">) => string;
  success: (toast: Omit<ToastInput, "tone">) => string;
  warning: (toast: Omit<ToastInput, "tone">) => string;
  error: (toast: Omit<ToastInput, "tone">) => string;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);
const DEFAULT_DURATIONS: Record<ToastTone, number> = {
  info: 3200,
  success: 2800,
  warning: 4800,
  error: 6200,
};

function createToastId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const pushToast = useCallback(
    (toast: ToastInput) => {
      const id = createToastId();
      const duration = toast.persistent ? 0 : toast.duration ?? DEFAULT_DURATIONS[toast.tone || "info"];
      const nextToast: Toast = {
        ...toast,
        id,
        createdAt: Date.now(),
      };

      setToasts((current) => [nextToast, ...current].slice(0, 5));

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          setToasts((current) => current.filter((item) => item.id !== id));
          timersRef.current.delete(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      pushToast,
      dismissToast,
      clearToasts,
      info: (toast) => pushToast({ ...toast, tone: "info" }),
      success: (toast) => pushToast({ ...toast, tone: "success" }),
      warning: (toast) => pushToast({ ...toast, tone: "warning" }),
      error: (toast) => pushToast({ ...toast, tone: "error" }),
    }),
    [toasts, pushToast, dismissToast, clearToasts],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToasts() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToasts must be used within a ToastProvider");
  }
  return context;
}
