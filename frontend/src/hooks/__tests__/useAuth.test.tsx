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
    mockFetchApi.mockRejectedValue(new Error('unauthenticated'));
  });

  it('starts unauthenticated when session check fails', async () => {
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/me');
  });

  it('restores session from HttpOnly cookie via /me', async () => {
    mockFetchApi.mockResolvedValueOnce({
      id: 'u1',
      email: 'agent@test.mil',
      role: 'user',
    });

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user?.email).toBe('agent@test.mil');
  });

  it('login stores WS token fallback and sets user', async () => {
    mockFetchApi
      .mockRejectedValueOnce(new Error('unauthenticated'))
      .mockResolvedValueOnce({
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

  it('logout clears session and calls logout endpoint', async () => {
    mockFetchApi
      .mockResolvedValueOnce({
        id: '1',
        email: 'a@b.c',
        role: 'user',
      })
      .mockResolvedValueOnce({ message: 'Logged out successfully' });

    AuthManager.setToken('tok');
    AuthManager.setUser({ id: '1', email: 'a@b.c', role: 'user' });

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.logout();
    });

    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(result.current.isAuthenticated).toBe(false);
    expect(AuthManager.getToken()).toBeNull();
  });
});