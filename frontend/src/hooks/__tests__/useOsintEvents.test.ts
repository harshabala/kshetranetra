import { renderHook, waitFor } from '@testing-library/react';
import { useOsintEvents } from '@/hooks/useOsintEvents';
import { fetchOsintEvents } from '@/lib/api';

jest.mock('@/lib/api', () => ({ fetchOsintEvents: jest.fn() }));
const mockFetch = fetchOsintEvents as jest.MockedFunction<typeof fetchOsintEvents>;

describe('useOsintEvents', () => {
  it('keeps events an array when the API answers with a non-list body', async () => {
    mockFetch.mockResolvedValue({ events: [] } as never);
    const { result } = renderHook(() => useOsintEvents());
    await waitFor(() => expect(mockFetch).toHaveBeenCalled());
    await waitFor(() => expect(Array.isArray(result.current.osintEvents)).toBe(true));
    expect(result.current.osintEvents).toEqual([]);
  });

  it('passes through a list of events', async () => {
    const event = { id: 'e1', source_dataset: 'opensky', latitude: 1, longitude: 2 };
    mockFetch.mockResolvedValue([event] as never);
    const { result } = renderHook(() => useOsintEvents());
    await waitFor(() => expect(result.current.osintEvents).toHaveLength(1));
  });
});
