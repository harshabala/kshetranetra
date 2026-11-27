'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useNotifications } from '@/components/NotificationProvider';
import type { NotificationType } from '@/hooks/useNotifications';

const TYPE_CONFIG: Record<
  NotificationType,
  { icon: string; color: string; label: string }
> = {
  info: { icon: 'ℹ', color: 'text-accent-breeze', label: 'INFO' },
  success: { icon: '📡', color: 'text-accent-breeze', label: 'UPDATE' },
  warning: { icon: '⚠', color: 'text-accent-sunset', label: 'WARNING' },
  error: { icon: '🔴', color: 'text-hostile', label: 'ALERT' },
};

function formatTimestamp(ts: number): string {
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'JUST NOW';
  if (mins < 60) return `${mins} MIN AGO`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} HOUR${hours === 1 ? '' : 'S'} AGO`;
  return new Date(ts).toLocaleDateString();
}

export default function NotificationCenter() {
  const { notifications, markAsRead, markAllAsRead, getUnreadCount } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const unreadCount = getUnreadCount();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="fixed top-4 right-4 z-[100] font-mono" ref={panelRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 border transition-all duration-300 ${isOpen ? 'bg-canvas-soft border-hairline text-accent-breeze' : 'bg-canvas-card border-hairline text-body hover:border-hairline hover:text-ink'}`}
        aria-label="Notifications"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center bg-red-600 text-[11px] font-normal text-ink">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <div
        className={`absolute top-14 right-0 w-80 max-h-[400px] bg-slate-950/95 border border-hairline backdrop-blur-md overflow-hidden transition-all duration-300 transform origin-top-right ${isOpen ? 'scale-100 opacity-100 translate-x-0' : 'scale-95 opacity-0 translate-x-4 pointer-events-none'}`}
      >
        <div className="p-3 border-b border-hairline flex justify-between items-center bg-canvas-soft">
          <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Signal Intelligence</span>
          {notifications.length > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-[11px] text-accent-breeze hover:text-accent-breeze uppercase tracking-tighter"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="overflow-y-auto max-h-[350px] custom-scrollbar">
          {notifications.length > 0 ? (
            notifications.map((notification) => {
              const config = TYPE_CONFIG[notification.type];
              return (
                <div
                  key={notification.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Mark notification read: ${notification.title}`}
                  onClick={() => markAsRead(notification.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      markAsRead(notification.id);
                    }
                  }}
                  className={`p-4 border-b border-hairline/50 flex gap-4 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${notification.read ? 'bg-transparent opacity-60' : 'bg-canvas-soft border-l-2 border-l-cyan-500'}`}
                >
                  <div className={`text-xl mt-0.5 ${config.color}`}>{config.icon}</div>
                  <div className="flex flex-col gap-1 overflow-hidden">
                    <div className="flex justify-between items-start gap-2">
                      <span className={`text-[11px] font-normal tracking-caption-mono-sm px-1 bg-slate-800 ${config.color}`}>
                        {config.label}
                      </span>
                      <span className="text-[11px] text-body-mid whitespace-nowrap">
                        {formatTimestamp(notification.timestamp)}
                      </span>
                    </div>
                    <h4 className={`text-xs font-normal leading-tight transition-colors ${notification.read ? 'text-body' : 'text-slate-100 group-hover:text-accent-breeze'}`}>
                      {notification.title}
                    </h4>
                    {notification.message && (
                      <p className="text-[11px] text-body-mid leading-snug">{notification.message}</p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-body-mid italic text-xs">
              No active signals detected.
            </div>
          )}
        </div>

        <div className="h-1 bg-gradient-to-r from-transparent via-cyan-900/20 to-transparent" />
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </div>
  );
}