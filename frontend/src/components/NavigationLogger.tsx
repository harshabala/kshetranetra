'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { opsLog } from '@/lib/ops-log';

export default function NavigationLogger() {
  const pathname = usePathname();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    opsLog.record({
      category: 'nav',
      level: 'info',
      action: 'ROUTE_CHANGE',
      message: `Navigated to ${pathname}`,
      path: pathname,
      detail: { route: pathname },
    });
  }, [pathname]);

  return null;
}