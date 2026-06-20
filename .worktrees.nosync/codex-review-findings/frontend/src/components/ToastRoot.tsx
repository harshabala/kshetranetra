"use client";

import type { ReactNode } from "react";
import ToastCenter from "@/components/ToastCenter";
import NotificationBridge from "@/components/NotificationBridge";
import NotificationCenter from "@/components/NotificationCenter";
import { NotificationProvider } from "@/components/NotificationProvider";
import { ToastProvider } from "@/hooks/useToasts";

export default function ToastRoot({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <NotificationProvider>
        {children}
        <ToastCenter />
        <NotificationBridge />
        <NotificationCenter />
      </NotificationProvider>
    </ToastProvider>
  );
}
