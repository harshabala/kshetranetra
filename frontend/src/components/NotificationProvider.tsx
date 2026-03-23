"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useNotificationStore, type NotificationStore } from "@/hooks/useNotifications";

const NotificationContext = createContext<NotificationStore | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const store = useNotificationStore();
  return (
    <NotificationContext.Provider value={store}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationStore {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
