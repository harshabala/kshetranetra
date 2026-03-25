'use client';
import { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';

interface UseApiDataResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useApiData<T>(endpoint: string, fallbackData?: T): UseApiDataResult<T> {
  const [data, setData] = useState<T | null>(fallbackData || null);
  const [loading, setLoading] = useState(!fallbackData);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchApi<T>(endpoint);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
      // Keep fallback data if API fails
      if (fallbackData && !data) setData(fallbackData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [endpoint]);

  return { data, loading, error, refetch: fetchData };
}
