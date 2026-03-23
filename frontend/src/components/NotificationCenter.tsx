"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNotifications } from "@/components/NotificationProvider";
import type { NotificationType } from "@/hooks/useNotifications";

const borderColor: Record<NotificationType, string> = {
  info: "border-l-[#48afff]",
  success: "border-l-[#42f5b6]",
  warning: "border-l-[#ff8e2b]",
  error: "border-l-[#ff4d6d]",
};

const dotColor: Record<NotificationType, string> = {
  info: "bg-[#48afff]",
  success: "bg-[#42f5b6]",
  warning: "bg-[#ff8e2b]",
  error: "bg-[#ff4d6d]",
};

const typeLabel: Record<NotificationType, string> = {
  info: "INFO",
  success: "OK",
  warning: "WARN",
  error: "ERR",
};

const typeLabelColor: Record<NotificationType, string> = {
  info: "text-[#48afff]",
  success: "text-[#42f5b6]",
  warning: "text-[#ff8e2b]",
  error: "text-[#ff4d6d]",
};

function relativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function NotificationCenter() {
  const { notifications, markAsRead, markAllAsRead, clearAll, getUnreadCount } =
    useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [hasNewPulse, setHasNewPulse] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);
  const unreadCount = getUnreadCount();

  // Pulse animation when new notifications arrive
  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setHasNewPulse(true);
      const timer = setTimeout(() => setHasNewPulse(false), 2000);
      return () => clearTimeout(timer);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) setIsOpen(false);
    },
    [],
  );

  return (
    <>
      {/* Bell Button - fixed top-right, offset to avoid overlap with toasts/command palette */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed top-5 right-[calc(1rem+7.5rem)] z-[70] flex items-center justify-center w-10 h-10 rounded-full border border-white/10 bg-[rgba(8,13,24,0.92)] backdrop-blur-md transition-all hover:border-white/25 hover:bg-[rgba(8,13,24,0.98)] sm:right-[calc(1.5rem+8rem)]"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
      >
        {/* Bell SVG */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-gray-400"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1 -right-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#ff0044] px-1 font-mono text-[9px] font-bold text-white ${
              hasNewPulse ? "animate-pulse" : ""
            }`}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Panel overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/50 backdrop-blur-[2px]"
          onClick={handleBackdropClick}
        >
          {/* Slide-in panel */}
          <div
            ref={panelRef}
            className="notification-panel-enter absolute right-0 top-0 h-full w-full max-w-md border-l border-white/10 bg-[rgba(6,8,18,0.96)] backdrop-blur-xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-[#48afff] shadow-[0_0_8px_#48afff]" />
                <h2 className="font-sans text-sm tracking-[0.3em] text-[#48afff]">
                  NOTIFICATIONS
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="rounded-full border border-white/10 px-3 py-1 font-mono text-[8px] tracking-[0.2em] text-gray-500 transition hover:border-white/20 hover:text-gray-300"
                    >
                      MARK ALL READ
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="rounded-full border border-kn-hostile/20 px-3 py-1 font-mono text-[8px] tracking-[0.2em] text-kn-hostile/60 transition hover:border-kn-hostile/40 hover:text-kn-hostile"
                    >
                      CLEAR
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="ml-2 rounded-full border border-white/10 px-2 py-1 font-mono text-[9px] tracking-[0.24em] text-gray-500 transition hover:border-white/20 hover:text-gray-200"
                  aria-label="Close notifications"
                >
                  X
                </button>
              </div>
            </div>

            {/* Notification list */}
            <div className="flex-1 overflow-y-auto" style={{ maxHeight: "70vh" }}>
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    className="text-gray-700 mb-4"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <p className="font-mono text-[11px] tracking-[0.3em] text-gray-600">
                    NO NOTIFICATIONS
                  </p>
                  <p className="mt-2 font-mono text-[9px] text-gray-700">
                    System alerts will appear here
                  </p>
                </div>
              ) : (
                <div className="flex flex-col">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      className={`group relative flex w-full text-left border-b border-white/5 border-l-2 px-5 py-4 transition hover:bg-white/[0.02] ${
                        borderColor[n.type]
                      } ${!n.read ? "bg-white/[0.015]" : ""}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {!n.read && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${dotColor[n.type]} shadow-[0_0_6px_currentColor] shrink-0`}
                            />
                          )}
                          <span
                            className={`font-mono text-[8px] tracking-[0.2em] ${typeLabelColor[n.type]}`}
                          >
                            {typeLabel[n.type]}
                          </span>
                          <span className="font-mono text-[8px] tracking-[0.15em] text-gray-600">
                            {relativeTime(n.timestamp)}
                          </span>
                        </div>
                        <p
                          className={`font-mono text-[11px] tracking-[0.1em] leading-relaxed ${
                            n.read ? "text-gray-500" : "text-gray-200"
                          }`}
                        >
                          {n.title}
                        </p>
                        {n.message && (
                          <p className="mt-1 font-mono text-[10px] leading-relaxed text-gray-500">
                            {n.message}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="border-t border-white/5 px-5 py-3 shrink-0">
                <p className="font-mono text-[8px] tracking-[0.2em] text-gray-600 text-center">
                  {notifications.length} NOTIFICATION{notifications.length !== 1 ? "S" : ""} — {unreadCount} UNREAD
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
