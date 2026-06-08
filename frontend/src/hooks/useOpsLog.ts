'use client';

import { useCallback, useEffect, useState } from 'react';
import { opsLog, type OpsLogEntry } from '@/lib/ops-log';

export function useOpsLog() {
  const [entries, setEntries] = useState<OpsLogEntry[]>([]);
  const [counts, setCounts] = useState(opsLog.getCounts());

  useEffect(() => {
    return opsLog.subscribe((all) => {
      setEntries([...all].reverse());
      setCounts(opsLog.getCounts());
    });
  }, []);

  const clear = useCallback(() => {
    opsLog.clear();
  }, []);

  const copyText = useCallback(async () => {
    const text = opsLog.exportText();
    await navigator.clipboard.writeText(text);
    return text;
  }, []);

  const copyJson = useCallback(async () => {
    const json = opsLog.exportJson();
    await navigator.clipboard.writeText(json);
    return json;
  }, []);

  return { entries, counts, clear, copyText, copyJson };
}