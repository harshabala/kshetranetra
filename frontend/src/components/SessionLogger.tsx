'use client';

import { useEffect } from 'react';
import { log } from '@/lib/logger';
import { opsLog } from '@/lib/ops-log';

export default function SessionLogger() {
  useEffect(() => {
    log.info('app', 'session start', { url: window.location.pathname });
    opsLog.record({
      category: 'system',
      level: 'info',
      action: 'SESSION_START',
      message: 'Browser session initialized',
      detail: { url: window.location.pathname },
    });
  }, []);
  return null;
}