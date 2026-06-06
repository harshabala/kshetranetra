'use client';
import { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '@/lib/api';
import { ApiError } from '@/lib/api-errors';
import { log } from '@/lib/logger';

interface UseApiDataResult<T> {
  data: T | null;
  loading: boolean;
  /** Human-readable message for inline UI */
  error: string | null;
  /** Typed error for ApiErrorBanner recovery actions */
  apiError: ApiError | null;
  refetch: () => void;
  /** True when showing fallback/seed data because API failed or not yet loaded */
  isDemoData: boolean;
}

export function useApiData<T>(endpoint: string, fallbackData?: T): UseApiDataResult<T> {
  const [data, setData] = useState<T | null>(fallbackData ?? null);
  const [loading, setLoading] = useState(!fallbackData);
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [fromApi, setFromApi] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setApiError(null);
      const result = await fetchApi<T>(endpoint);
      setData(result);
      setFromApi(true);
    } catch (err: unknown) {
      const apiErr = err instanceof ApiError ? err : new ApiError(String(err), 'UNKNOWN', 0);
      log.error('useApiData', `fetch failed: ${endpoint}`, { error: String(err) });
      setApiError(apiErr);
      setError(apiErr.message);
      setFromApi(false);
      if (fallbackData) setData(fallbackData);
    } finally {
      setLoading(false);
    }
  }, [endpoint, fallbackData]);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const isDemoData = Boolean(fallbackData && !fromApi && !loading);

  return { data, loading, error, apiError, refetch: fetchData, isDemoData };
}