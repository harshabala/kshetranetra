'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import GlobalSidebar from '@/components/GlobalSidebar';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0a]">
      <GlobalSidebar currentPath={pathname} />
      <main className="flex-1 min-h-screen overflow-y-auto overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
