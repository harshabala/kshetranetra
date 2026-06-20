"use client";

import { useEffect, useRef } from "react";
import { useToasts } from "@/hooks/useToasts";
import { useNotifications } from "@/components/NotificationProvider";
import type { NotificationType } from "@/hooks/useNotifications";

/**
 * Bridges the toast system to the notification center.
 * Every toast that fires is also stored as a persistent notification.
 * Must be rendered inside both ToastProvider and NotificationProvider.
 */
export default function NotificationBridge() {
  const { toasts } = useToasts();
  const { addNotification } = useNotifications();
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const toast of toasts) {
      if (!seenIdsRef.current.has(toast.id)) {
        seenIdsRef.current.add(toast.id);
        addNotification({
          type: (toast.tone || "info") as NotificationType,
          title: toast.title,
          message: toast.message || "",
        });
      }
    }
  }, [toasts, addNotification]);

  return null;
}
