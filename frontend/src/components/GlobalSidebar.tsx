'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export interface GlobalSidebarProps {
  currentPath: string;
}

interface NavLink {
  path: string;
  label: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  links: NavLink[];
}

// SVG icon wrappers — each returns a 16×16 svg element
function IconDashboard() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconScenarios() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l-5.5 8.5h11L12 2zM12 22l5.5-8.5h-11L12 22z" />
    </svg>
  );
}

function IconMap() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 20l-5.447-2.724A2 2 0 013 15.489V5.236a2 2 0 012.894-1.789L12 6l6.106-3.053A2 2 0 0121 4.736v10.253a2 2 0 01-1.106 1.789L15 19l-6 1zM9 20V6m6 13V6" />
    </svg>
  );
}

function IconWargames() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z" />
      <path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
      <path d="M9.5 14c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5S8 21.33 8 20.5v-5c0-.83.67-1.5 1.5-1.5z" />
      <path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z" />
      <path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z" />
      <path d="M15.5 9H14v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z" />
      <path d="M10 9.5c0 .83-.67 1.5-1.5 1.5h-5C2.67 11 2 10.33 2 9.5S2.67 8 3.5 8h5c.83 0 1.5.67 1.5 1.5z" />
      <path d="M8.5 15H10v-1.5c0-.83-.67-1.5-1.5-1.5S7 12.67 7 13.5s.67 1.5 1.5 1.5z" />
    </svg>
  );
}

function IconFlashpoints() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconTheaters() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}

function IconIntel() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconOrbat() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
}

function IconArsenal() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
  );
}

function IconAlliances() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
}

function IconAnalytics() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

function IconCompare() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
    </svg>
  );
}

function IconNuclear() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10V4m0 16v-2" />
      <path d="M6.34 17.66L4.93 19.07M19.07 4.93l-1.41 1.41" />
      <path d="M17.66 17.66l1.41 1.41M4.93 4.93l1.41 1.41" />
      <path d="M20 12h2M2 12h2" />
    </svg>
  );
}

function IconCyber() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function IconDoctrines() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function IconHeadToHead() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconSupplyChains() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
    </svg>
  );
}

function IconTemplates() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
    </svg>
  );
}

function IconAdmin() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconNotifications() {
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  );
}

const baseNavGroups: NavGroup[] = [
  {
    title: 'SIMULATE',
    links: [
      { path: '/war-room', label: 'WAR ROOM', icon: <IconMap /> },
      { path: '/dashboard', label: 'DASHBOARD', icon: <IconDashboard /> },
      { path: '/scenarios', label: 'SCENARIOS', icon: <IconScenarios /> },
      { path: '/map', label: 'TACTICAL MAP', icon: <IconMap /> },
      { path: '/theaters', label: 'THEATERS', icon: <IconTheaters /> },
      { path: '/country', label: 'COUNTRIES', icon: <IconMap /> },
      { path: '/wargames', label: 'WARGAMES', icon: <IconWargames /> },
      { path: '/flashpoints', label: 'FLASHPOINTS', icon: <IconFlashpoints /> },
    ],
  },
  {
    title: 'RESEARCH',
    links: [
      { path: '/intel', label: 'INTEL', icon: <IconIntel /> },
      { path: '/orbat', label: 'ORBAT', icon: <IconOrbat /> },
      { path: '/inventory', label: 'ARSENAL', icon: <IconArsenal /> },
      { path: '/alliances', label: 'ALLIANCES', icon: <IconAlliances /> },
      { path: '/analytics', label: 'ANALYTICS', icon: <IconAnalytics /> },
      { path: '/compare', label: 'COMPARE', icon: <IconCompare /> },
      { path: '/nuclear', label: 'NUCLEAR', icon: <IconNuclear /> },
      { path: '/cyber', label: 'CYBER', icon: <IconCyber /> },
      { path: '/doctrines', label: 'DOCTRINES', icon: <IconDoctrines /> },
      { path: '/head-to-head', label: 'HEAD-TO-HEAD', icon: <IconHeadToHead /> },
      { path: '/supply-chains', label: 'SUPPLY CHAINS', icon: <IconSupplyChains /> },
    ],
  },
  {
    title: 'SETTINGS',
    links: [
      { path: '/settings/llm', label: 'LLM ENGINE', icon: <IconDoctrines /> },
      { path: '/settings/notifications', label: 'NOTIFICATIONS', icon: <IconNotifications /> },
    ],
  },
  {
    title: 'SUPPORT',
    links: [
      { path: '/help', label: 'HELP', icon: <IconDoctrines /> },
      { path: '/onboarding', label: 'ONBOARDING', icon: <IconTemplates /> },
      { path: '/templates', label: 'TEMPLATES', icon: <IconTemplates /> },
    ],
  },
];

const adminNavGroup: NavGroup = {
  title: 'ADMIN',
  links: [
    { path: '/system/health', label: 'SYSTEM HEALTH', icon: <IconSettings /> },
    { path: '/admin/logs', label: 'SYSTEM LOGS', icon: <IconDoctrines /> },
    { path: '/admin', label: 'ADMIN SYSTEM', icon: <IconAdmin /> },
  ],
};

export default function GlobalSidebar({ currentPath }: GlobalSidebarProps) {
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const navGroups = useMemo(
    () => (user?.role === 'admin' ? [...baseNavGroups, adminNavGroup] : baseNavGroups),
    [user?.role],
  );

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileOpen]);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [currentPath]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsMobileOpen(true)}
        className="md:hidden fixed top-3 left-3 z-[60] flex h-10 w-10 items-center justify-center rounded-lg border border-[rgba(201,152,58,0.35)] bg-[#080a10]/95 text-[#c9983a] font-mono text-lg shadow-lg backdrop-blur-sm"
        aria-label="Open navigation menu"
      >
        ☰
      </button>

      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-[1px]"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <div
        className={`fixed md:relative inset-y-0 left-0 z-50 md:z-auto h-screen flex flex-col bg-[#080a10] border-r border-[rgba(55,68,100,0.35)] transition-all duration-300 ease-in-out overflow-hidden ${
          isCollapsed ? 'w-14 md:w-14' : 'w-60'
        } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
      {/* Left amber brand accent line */}
      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#c9983a] opacity-80 pointer-events-none" />

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between px-4 pt-5 pb-4 shrink-0 pl-5">
        {!isCollapsed && (
          <div className="flex flex-col gap-1 min-w-0">
            {/* Brand name */}
            <span
              className="font-serif italic text-[18px] leading-tight tracking-wide text-[#f0e6cc] truncate"
            >
              KSHETRA·NETRA
            </span>

            {/* Sub-label */}
            <span
              className="font-mono text-[8px] tracking-[0.25em] uppercase text-[#c9983a]"
            >
              GEOPOLITICAL INTELLIGENCE SYSTEM
            </span>

            {/* Uplink status */}
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#6a788c]">
                UPLINK SECURE
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="md:hidden p-1 rounded text-[#6a788c] hover:text-[#c9983a] transition-colors"
            aria-label="Close navigation menu"
          >
            ✕
          </button>

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`hidden md:block p-1 rounded text-[#6a788c] hover:text-[#c9983a] transition-colors focus:outline-none ${
              isCollapsed ? 'mx-auto mt-1' : 'mt-1'
            }`}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg
              width="16"
              height="16"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`}
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Navigation ─────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden pb-2" style={{ scrollbarWidth: 'none' }}>
        {navGroups.map((group, groupIndex) => {
          const groupCollapsed = collapsedGroups[group.title] ?? false;
          return (
          <div key={group.title} className="mb-1">
            <div className={`${groupIndex === 0 ? 'mt-1' : 'mt-3'}`}>
              <div className="h-px bg-[rgba(201,152,58,0.10)] mx-0" />
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({
                      ...prev,
                      [group.title]: !prev[group.title],
                    }))
                  }
                  className="w-full px-5 pt-2 pb-1 flex items-center justify-between text-left hover:text-[#c9983a]"
                >
                  <span className="font-mono text-[9px] tracking-[0.28em] uppercase text-[#6a788c]">
                    {group.title}
                  </span>
                  <span className="text-[#6a788c] text-[10px]">{groupCollapsed ? '+' : '−'}</span>
                </button>
              )}
              {isCollapsed && <div className="h-2" />}
            </div>

            <ul className={groupCollapsed && !isCollapsed ? 'hidden' : ''}>
              {group.links.map((link) => {
                const isActive =
                  currentPath === link.path ||
                  (link.path !== '/' && currentPath.startsWith(link.path));

                return (
                  <li key={link.path} className="relative group">
                    <Link href={link.path} className="block" onClick={() => setIsMobileOpen(false)}>
                      <div
                        className={`flex items-center h-9 transition-colors ${
                          isCollapsed ? 'justify-center px-0' : 'pl-5 pr-3'
                        } ${
                          isActive
                            ? 'border-l-[3px] border-[#c9983a] bg-[rgba(201,152,58,0.08)] text-[#e8b84b]'
                            : 'border-l-[3px] border-transparent hover:bg-white/[0.04] hover:text-[#ddd5c0] text-[#6a788c]'
                        }`}
                      >
                        {/* Icon */}
                        <span
                          className={`shrink-0 flex items-center justify-center transition-colors ${
                            isActive ? 'text-[#c9983a]' : 'text-[#6a788c] group-hover:text-[#9aabb8]'
                          } ${isCollapsed ? '' : 'mr-3'}`}
                        >
                          {link.icon}
                        </span>

                        {/* Label — hidden when collapsed */}
                        {!isCollapsed && (
                          <span className="font-sans font-semibold text-[13px] tracking-widest uppercase truncate leading-none">
                            {link.label}
                          </span>
                        )}
                      </div>
                    </Link>

                    {/* Collapsed tooltip */}
                    {isCollapsed && (
                      <div className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 z-50 hidden group-hover:flex items-center">
                        <div className="ml-1 bg-[#080a10] border border-[rgba(201,152,58,0.4)] text-[#c9983a] font-mono text-[10px] tracking-[0.15em] uppercase px-2.5 py-1 rounded whitespace-nowrap shadow-lg">
                          {link.label}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
        })}
      </nav>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div
        className={`shrink-0 border-t border-[rgba(255,255,255,0.06)] px-4 py-3 flex flex-col gap-2 ${
          isCollapsed ? 'items-center px-2' : 'items-start px-5'
        }`}
      >
        {isCollapsed ? (
          <div className="w-6 h-6 rounded-full border border-dashed border-[rgba(201,152,58,0.4)] animate-[spin_12s_linear_infinite]" />
        ) : user ? (
          <>
            <div className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#6a788c] truncate w-full">
              {user.display_name ?? user.email}
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#c9983a] hover:text-[#e8b84b] transition-colors text-left"
            >
              SIGN OUT
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="font-mono text-[9px] tracking-[0.2em] uppercase text-[#c9983a] hover:text-[#e8b84b]"
            >
              SIGN IN →
            </Link>
            <Link
              href="/register"
              className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#6a788c] hover:text-[#c9983a]"
            >
              CREATE ACCOUNT
            </Link>
          </>
        )}
      </div>
    </div>
    </>
  );
}
