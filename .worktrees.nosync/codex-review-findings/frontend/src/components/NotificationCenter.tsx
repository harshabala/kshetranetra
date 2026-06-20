'use client';

import React, { useState, useEffect, useRef } from 'react';

type NotificationType = 'FLASH' | 'ALERT' | 'UPDATE' | 'INFO' | 'WARNING';

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  timestamp: string;
  read: boolean;
}

const TYPE_CONFIG = {
  FLASH: { icon: '⚡', color: 'text-yellow-400' },
  ALERT: { icon: '🔴', color: 'text-red-500' },
  UPDATE: { icon: '📡', color: 'text-cyan-400' },
  INFO: { icon: 'ℹ', color: 'text-blue-400' },
  WARNING: { icon: '⚠', color: 'text-orange-500' },
};

const MOCK_NOTIFICATIONS: Notification[] = [
  { id: '1', type: 'FLASH', title: 'PLA naval exercises detected near Taiwan', timestamp: '2 MIN AGO', read: false },
  { id: '2', type: 'ALERT', title: 'Russian strategic bomber patrol near Alaska', timestamp: '15 MIN AGO', read: false },
  { id: '3', type: 'UPDATE', title: 'India tests Agni-V MIRV capability', timestamp: '1 HOUR AGO', read: true },
  { id: '4', type: 'INFO', title: 'UN Security Council emergency session called', timestamp: '2 HOURS AGO', read: false },
  { id: '5', type: 'WARNING', title: 'Cyber attack detected on NATO systems', timestamp: '5 HOURS AGO', read: false },
];

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [justDismissed, setJustDismissed] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Auto-dismiss logic for the "Flash" notification (example)
  useEffect(() => {
    const timer = setTimeout(() => {
      // Logic for dismissing notifications if we were doing active toasts
      // Since this is a center, we'll just mock the auto-read for new ones or similar
    }, 10000);
    return () => clearTimeout(timer);
  }, []);

  // Close panel on outside click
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

  const toggleRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div className="fixed top-4 right-4 z-[100] font-mono" ref={panelRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-lg border transition-all duration-300 ${isOpen ? 'bg-cyan-900/40 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-100'}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Panel */}
      <div 
        className={`absolute top-14 right-0 w-80 max-h-[400px] bg-slate-950/95 border border-slate-800 rounded-lg shadow-2xl backdrop-blur-md overflow-hidden transition-all duration-300 transform origin-top-right ${isOpen ? 'scale-100 opacity-100 translate-x-0' : 'scale-95 opacity-0 translate-x-4 pointer-events-none'}`}
      >
        {/* Header */}
        <div className="p-3 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Signal Intelligence</span>
          <button 
            onClick={markAllRead}
            className="text-[10px] text-cyan-500 hover:text-cyan-400 uppercase tracking-tighter"
          >
            Mark all read
          </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto max-h-[350px] custom-scrollbar">
          {notifications.length > 0 ? (
            notifications.map(notification => (
              <div 
                key={notification.id}
                onClick={() => toggleRead(notification.id)}
                className={`p-4 border-b border-slate-800/50 flex gap-4 transition-colors cursor-pointer group ${notification.read ? 'bg-transparent opacity-60' : 'bg-slate-900/30 border-l-2 border-l-cyan-500'}`}
              >
                <div className={`text-xl mt-0.5 ${TYPE_CONFIG[notification.type].color}`}>
                  {TYPE_CONFIG[notification.type].icon}
                </div>
                <div className="flex flex-col gap-1 overflow-hidden">
                  <div className="flex justify-between items-start gap-2">
                    <span className={`text-[9px] font-black tracking-widest px-1 rounded bg-slate-800 ${TYPE_CONFIG[notification.type].color}`}>
                      {notification.type}
                    </span>
                    <span className="text-[9px] text-slate-500 whitespace-nowrap">{notification.timestamp}</span>
                  </div>
                  <h4 className={`text-xs font-bold leading-tight transition-colors ${notification.read ? 'text-slate-400' : 'text-slate-100 group-hover:text-cyan-400'}`}>
                    {notification.title}
                  </h4>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-600 italic text-xs">
              No active signals detected.
            </div>
          )}
        </div>

        {/* Footer Decoration */}
        <div className="h-1 bg-gradient-to-r from-transparent via-cyan-900/20 to-transparent"></div>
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
