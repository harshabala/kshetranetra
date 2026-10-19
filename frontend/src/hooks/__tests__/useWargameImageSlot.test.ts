import { renderHook, waitFor, act } from '@testing-library/react';
import { useWargameImageSlot } from '@/hooks/useWargameImageSlot';
import { fetchWargameImage, getWargameImageStatus } from '@/lib/api';

jest.mock('@/lib/api', () => ({
  fetchWargameImage: jest.fn(),
  getWargameImageStatus: jest.fn(),
}));
jest.mock('@/lib/auth', () => ({
  AuthManager: { hasSession: () => true, ensureGuestBackendSession: jest.fn() },
}));

const mockFetchImage = fetchWargameImage as jest.MockedFunction<typeof fetchWargameImage>;
const mockStatus = getWargameImageStatus as jest.MockedFunction<typeof getWargameImageStatus>;

describe('useWargameImageSlot', () => {
  beforeAll(() => {
    Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:x'), revokeObjectURL: jest.fn() });
  });

  it('loads once when rendered without a poll provider (no render/fetch loop)', async () => {
    mockFetchImage.mockResolvedValue(new Blob(['x']));
    mockStatus.mockResolvedValue({ image_status: {} } as never);

    const { result } = renderHook(() =>
      useWargameImageSlot({ sessionId: 's1', turn: 1, slot: 'hero' }),
    );
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(mockFetchImage).toHaveBeenCalledTimes(1);
    expect(result.current.objectUrl).toBe('blob:x');
  });
});
