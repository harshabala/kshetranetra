import { act, renderHook, waitFor } from '@testing-library/react';
import { useApiData } from '@/hooks/useApiData';
import { fetchApi } from '@/lib/api';
import { ApiError } from '@/lib/api-errors';

jest.mock('@/lib/api', () => ({
  fetchApi: jest.fn(),
}));

const mockFetchApi = fetchApi as jest.MockedFunction<typeof fetchApi>;

describe('useApiData', () => {
  beforeEach(() => {
    mockFetchApi.mockReset();
  });

  it('loads data from API successfully', async () => {
    mockFetchApi.mockResolvedValueOnce([{ id: 1 }]);
    const { result } = renderHook(() => useApiData<unknown[]>('/api/test'));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual([{ id: 1 }]);
    expect(result.current.error).toBeNull();
    expect(result.current.isDemoData).toBe(false);
  });

  it('uses fallback and sets isDemoData on API failure', async () => {
    mockFetchApi.mockRejectedValueOnce(new ApiError('offline', 'NETWORK', 0));
    const fallback = [{ seed: true }];
    const { result } = renderHook(() => useApiData('/api/test', fallback));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(fallback);
    expect(result.current.isDemoData).toBe(true);
    expect(result.current.error).toBe('offline');
    expect(result.current.apiError?.code).toBe('NETWORK');
  });

  it('refetch retries the request', async () => {
    mockFetchApi
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce({ ok: true });
    const { result } = renderHook(() => useApiData<{ ok: boolean }>('/api/retry', { ok: false }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isDemoData).toBe(true);

    await act(async () => {
      await result.current.refetch();
    });
    await waitFor(() => expect(result.current.data).toEqual({ ok: true }));
    expect(result.current.isDemoData).toBe(false);
  });
});