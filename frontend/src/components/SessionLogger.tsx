'use client';

import { useEffect } from 'react';
import { log } from '@/lib/logger';

export default function SessionLogger() {
  useEffect(() => {
    log.info('app', 'session start', { url: window.location.pathname });
  }, []);
  return null;
}