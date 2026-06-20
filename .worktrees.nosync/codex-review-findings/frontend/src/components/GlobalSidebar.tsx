'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export interface GlobalSidebarProps {
  currentPath: string;
}

interface NavLink {
  path: string;
  label: string;
  icon: string | React.ReactNode;
}

interface NavGroup {
  title: string;
  links: NavLink[];
}

const navGroups: NavGroup[] = [
  {
    title: 'OPERATIONS',
    links: [
      { path: '/dashboard', label: 'DASHBOARD', icon: '◉' },
      { path: '/scenarios', label: 'SCENARIOS', icon: <path d="M12 2l-5.5 8.5h11L12 2zM12 22l5.5-8.5h-11L12 22z" /> },
      { path: '/map', label: 'TACTICAL MAP', icon: <path d="M9 20l-5.447-2.724A2 2 0 013 15.489V5.236a2 2 0 012.894-1.789L12 6l6.106-3.053A2 2 0 0121 4.736v10.253a2 2 0 01-1.106 1.789L15 19l-6 1zM9 20V6m6 13V6" /> },
      { path: '/wargames', label: 'WARGAMES', icon: '⚔' },
      { path: '/flashpoints', label: 'FLASHPOINTS', icon: '⚠' },
      { path: '/theaters', label: 'THEATERS', icon: '🗺' },
    ]
  },
  {
    title: 'INTELLIGENCE',
    links: [
      { path: '/intel', label: 'INTEL', icon: '🔍' },
      { path: '/orbat', label: 'ORBAT', icon: <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m16-10a4 4 0 100-8 4 4 0 000 8z" /> },
      { path: '/inventory', label: 'ARSENAL', icon: <path d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /> },
      { path: '/alliances', label: 'ALLIANCES', icon: <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /> },
    ]
  },
  {
    title: 'ANALYSIS',
    links: [
      { path: '/analytics', label: 'ANALYTICS', icon: <path d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2 2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
      { path: '/compare', label: 'COMPARE', icon: <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /> },
      { path: '/nuclear', label: 'NUCLEAR', icon: '☢' },
      { path: '/cyber', label: 'CYBER', icon: '▣' },
      { path: '/doctrines', label: 'DOCTRINES', icon: '📋' },
      { path: '/head-to-head', label: 'HEAD-TO-HEAD', icon: '⚡' },
      { path: '/supply-chains', label: 'SUPPLY CHAINS', icon: '🔗' },
    ]
  },
  {
    title: 'SYSTEM',
    links: [
      { path: '/templates', label: 'TEMPLATES', icon: <path d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /> },
      { path: '/admin', label: 'ADMIN SYSTEM', icon: <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /> },
    ]
  }
];

export default function GlobalSidebar({ currentPath }: GlobalSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div 
      className={`h-screen bg-[#050505] border-r border-[#00e5ff]/20 text-gray-400 font-mono transition-all duration-300 ease-in-out flex flex-col pt-4 ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Header / Collapse Toggle */}
      <div className={`flex items-center mb-6 px-4 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!isCollapsed && (
          <div className="font-bold text-[#00e5ff] tracking-widest flex items-center gap-2 text-sm">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zm0 22l-10-5V7l10 5 10-5v12l-10 5z" />
            </svg>
            KSHETRA
          </div>
        )}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-gray-500 hover:text-[#00e5ff] transition-colors focus:outline-none p-1 rounded hover:bg-[#00e5ff]/10"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" 
               className={`transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`}>
             <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto no-scrollbar py-2">
        {navGroups.map((group) => (
          <div key={group.title} className="mb-4">
            {!isCollapsed && (
              <div className="px-5 mb-2 text-[10px] font-bold tracking-[0.2em] text-gray-600">
                {group.title}
              </div>
            )}
            {isCollapsed && (
              <div className="mx-4 mb-2 h-px bg-white/10" />
            )}
            
            <ul className="space-y-1">
              {group.links.map((link) => {
                const isActive = currentPath === link.path || (link.path !== '/' && currentPath.startsWith(link.path));
                
                return (
                  <li key={link.path}>
                    <Link href={link.path}>
                      <div className={`flex items-center mx-2 px-2 py-2 rounded transition-colors group ${
                        isActive 
                          ? 'bg-[#00e5ff]/10 text-[#00e5ff] border-l-2 border-[#00e5ff]' 
                          : 'hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                      }`}>
                        <div className="flex-shrink-0 w-6 h-6 flex justify-center items-center">
                          {typeof link.icon === 'string' ? (
                            <span className="text-base leading-none translate-y-[1px]">{link.icon}</span>
                          ) : (
                            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              {link.icon}
                              {isActive && link.path === '/admin' && <circle cx="12" cy="12" r="3" />}
                            </svg>
                          )}
                        </div>
                        
                        {!isCollapsed && (
                          <span className="ml-3 text-xs tracking-widest mt-[2px] truncate font-bold">
                            {link.label}
                          </span>
                        )}

                        {/* Tooltip for collapsed mode */}
                        {isCollapsed && (
                          <div className="absolute left-16 bg-black border border-[#00e5ff] text-[#00e5ff] px-2 py-1 ml-2 rounded text-xs tracking-widest hidden group-hover:block z-50 pointer-events-none shadow-[0_0_10px_rgba(0,229,255,0.2)]">
                            {link.label}
                          </div>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer / Status */}
      <div className="p-4 border-t border-white/10 mt-auto flex flex-col items-center justify-center opacity-70 hover:opacity-100 transition-opacity">
        <div className="w-8 h-8 rounded-full border-2 border-dashed border-[#00e5ff]/50 animate-[spin_10s_linear_infinite] flex items-center justify-center">
          <div className="w-2 h-2 bg-[#00e5ff] rounded-full shadow-[0_0_5px_#00e5ff]"></div>
        </div>
        {!isCollapsed && (
          <div className="text-[10px] text-gray-500 mt-2 tracking-widest uppercase">
            UPLINK SECURE
          </div>
        )}
      </div>

    </div>
  );
}
