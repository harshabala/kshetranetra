import { renderHook, act, waitFor } from '@testing-library/react';
import { useAuth } from '@/hooks/useAuth';
import { AuthManager } from '@/lib/auth';
import { fetchApi } from '@/lib/api';

jest.mock('@/lib/api', () => ({
  fetchApi: jest.fn(),
}));

const mockFetchApi = fetchApi as jest.MockedFunction<typeof fetchApi>;

describe('useAuth', () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetchApi.mockReset();
    global.fetch = jest.fn();
  });

  it('starts unauthenticated when no token', async () => {
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('login stores token and sets user', async () => {
    mockFetchApi.mockResolvedValueOnce({
      access_token: 'tok-abc',
      user_id: 'u1',
      email: 'agent@test.mil',
    });

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.login({ email: 'agent@test.mil', password: 'secret' });
    });

    expect(ok).toBe(true);
    expect(result.current.isAuthenticated).toBe(true);
    expect(AuthManager.getToken()).toBe('tok-abc');
    expect(result.current.user?.email).toBe('agent@test.mil');
  });

  it('logout clears session', async () => {
    AuthManager.setToken('tok');
    AuthManager.setUser({ id: '1', email: 'a@b.c', role: 'user' });

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(AuthManager.getToken()).toBeNull();
  });
});