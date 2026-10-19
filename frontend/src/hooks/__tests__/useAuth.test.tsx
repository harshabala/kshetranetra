import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { AuthManager } from '@/lib/auth';
import { fetchApi } from '@/lib/api';

jest.mock('@/lib/api', () => ({
  fetchApi: jest.fn(),
}));

jest.mock('@/lib/dev-guest', () => ({
  DEV_GUEST_USER: {
    id: 'dev-guest',
    email: 'guest@local.dev',
    display_name: 'Guest Analyst',
    role: 'guest',
  },
  isDevGuestModeEnabled: () => true,
}));

const mockFetchApi = fetchApi as jest.MockedFunction<typeof fetchApi>;

function authWrapper({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe('useAuth', () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetchApi.mockReset();
    mockFetchApi.mockRejectedValue(new Error('unauthenticated'));
  });

  it('starts unauthenticated when session check fails', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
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

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user?.email).toBe('agent@test.mil');
  });

  it('login keeps the JWT out of localStorage and sets user', async () => {
    mockFetchApi
      .mockRejectedValueOnce(new Error('unauthenticated'))
      .mockResolvedValueOnce({
        access_token: 'tok-abc',
        user_id: 'u1',
        email: 'agent@test.mil',
      });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.login({ email: 'agent@test.mil', password: 'secret' });
    });

    expect(ok).toBe(true);
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem('kshetra_token')).toBeNull();
    expect(JSON.stringify({ ...localStorage })).not.toContain('tok-abc');
    expect(AuthManager.hasSession()).toBe(true);
    expect(result.current.user?.email).toBe('agent@test.mil');
  });

  it('continueAsGuest obtains backend guest JWT', async () => {
    mockFetchApi
      .mockRejectedValueOnce(new Error('unauthenticated'))
      .mockResolvedValueOnce({
        access_token: 'guest-tok',
        user_id: 'guest-uuid',
        email: 'guest@local.dev',
        role: 'guest',
      });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.continueAsGuest();
    });

    expect(ok).toBe(true);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isGuest).toBe(true);
    expect(result.current.user?.email).toBe('guest@local.dev');
    expect(AuthManager.isGuestSession()).toBe(true);
    expect(JSON.stringify({ ...localStorage })).not.toContain('guest-tok');
    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/dev-guest', expect.objectContaining({ method: 'POST' }));
  });

  it('restores a guest session from the cookie without minting a new guest', async () => {
    AuthManager.setGuestSession({
      id: 'guest-uuid',
      email: 'guest@local.dev',
      role: 'guest',
    });
    mockFetchApi.mockResolvedValueOnce({
      id: 'guest-uuid',
      email: 'guest@local.dev',
      role: 'guest',
    });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isGuest).toBe(true);
    expect(result.current.user?.id).toBe('guest-uuid');
    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/me');
    expect(mockFetchApi).not.toHaveBeenCalledWith('/api/auth/dev-guest', expect.anything());
  });

  it('re-establishes an expired guest session on mount', async () => {
    AuthManager.setGuestSession();
    mockFetchApi
      .mockRejectedValueOnce(new Error('unauthenticated'))
      .mockResolvedValueOnce({
      access_token: 'guest-tok',
      user_id: 'guest-uuid',
      email: 'guest@local.dev',
      role: 'guest',
    });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isGuest).toBe(true);
    expect(result.current.user?.id).toBe('guest-uuid');
    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/dev-guest', expect.objectContaining({ method: 'POST' }));
  });

  it('purges a JWT left in localStorage by older builds', async () => {
    localStorage.setItem('kshetra_token', 'legacy-jwt');

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(localStorage.getItem('kshetra_token')).toBeNull();
  });

  it('logout clears session and calls logout endpoint', async () => {
    mockFetchApi
      .mockResolvedValueOnce({
        id: '1',
        email: 'a@b.c',
        role: 'user',
      })
      .mockResolvedValueOnce({ message: 'Logged out successfully' });

    AuthManager.setUser({ id: '1', email: 'a@b.c', role: 'user' });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.logout();
    });

    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(result.current.isAuthenticated).toBe(false);
    expect(AuthManager.hasSession()).toBe(false);
  });

  it('guest logout also clears the server cookie', async () => {
    AuthManager.setGuestSession();
    mockFetchApi
      .mockResolvedValueOnce({ id: 'g', email: 'guest@local.dev', role: 'guest' })
      .mockResolvedValueOnce({ message: 'Logged out successfully' });

    const { result } = renderHook(() => useAuth(), { wrapper: authWrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.logout();
    });

    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(AuthManager.isGuestSession()).toBe(false);
  });
});