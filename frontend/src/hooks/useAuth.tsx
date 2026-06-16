'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AuthManager, AuthUser } from '@/lib/auth';
import { fetchApi } from '@/lib/api';
import { DEV_GUEST_USER, isDevGuestModeEnabled } from '@/lib/dev-guest';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData extends LoginCredentials {
  display_name?: string;
  password_confirm?: string;
  accept_terms?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
}

interface TokenResponse {
  access_token: string;
  user_id: string;
  email: string;
  role?: string;
  email_verified?: boolean;
}

export interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  continueAsGuest: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
  devGuestMode: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
    isAuthenticated: false,
    isGuest: false,
  });

  const syncFromStorage = useCallback(async () => {
    if (AuthManager.isGuestSession()) {
      if (!AuthManager.getToken()) {
        await AuthManager.ensureGuestBackendSession();
      }
      const user = AuthManager.getUser() ?? DEV_GUEST_USER;
      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
        isGuest: true,
      });
      return;
    }

    try {
      const user = await fetchApi<AuthUser>('/api/auth/me');
      AuthManager.clearGuestSession();
      AuthManager.setUser(user);
      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
        isGuest: false,
      });
    } catch {
      AuthManager.removeToken('expired');
      setState({
        user: null,
        loading: false,
        error: null,
        isAuthenticated: false,
        isGuest: false,
      });
    }
  }, []);

  useEffect(() => {
    void syncFromStorage();

    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === 'kshetra_token' ||
        ev.key === 'kshetra_user' ||
        ev.key === 'kshetra_guest'
      ) {
        void syncFromStorage();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [syncFromStorage]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await fetchApi<TokenResponse>('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      AuthManager.clearGuestSession();
      if (response.access_token) {
        AuthManager.setToken(response.access_token, { email: response.email });
      }
      const user: AuthUser = {
        id: response.user_id,
        email: response.email,
        role: response.role ?? 'user',
        email_verified: response.email_verified ?? false,
      };
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
        isGuest: false,
      });

      return true;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Login failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
  }, []);

  const continueAsGuest = useCallback(async () => {
    if (!isDevGuestModeEnabled()) return false;
    const ok = await AuthManager.ensureGuestBackendSession();
    if (!ok) return false;
    const user = AuthManager.getUser() ?? DEV_GUEST_USER;
    setState({
      user,
      loading: false,
      error: null,
      isAuthenticated: true,
      isGuest: true,
    });
    return true;
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await fetchApi<TokenResponse>('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          display_name: data.display_name,
          accept_terms: data.accept_terms ?? false,
        }),
      });

      AuthManager.clearGuestSession();
      if (response.access_token) {
        AuthManager.setToken(response.access_token, { email: response.email });
      }
      const user: AuthUser = {
        id: response.user_id,
        email: response.email,
        role: response.role ?? 'user',
        email_verified: response.email_verified ?? false,
      };
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
        isGuest: false,
      });

      return true;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Registration failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const user = await fetchApi<AuthUser>('/api/auth/me');
      AuthManager.setUser(user);
      setState((prev) => ({
        ...prev,
        user,
        isAuthenticated: true,
        isGuest: false,
      }));
    } catch {
      // Keep existing session if refresh fails transiently
    }
  }, []);

  const logout = useCallback(async () => {
    const wasGuest = AuthManager.isGuestSession();
    if (!wasGuest) {
      try {
        await fetchApi('/api/auth/logout', { method: 'POST' });
      } catch {
        // Clear local session even if logout request fails
      }
    }
    AuthManager.removeToken();
    setState({
      user: null,
      loading: false,
      error: null,
      isAuthenticated: false,
      isGuest: false,
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      register,
      logout,
      continueAsGuest,
      refreshUser,
      devGuestMode: isDevGuestModeEnabled(),
    }),
    [state, login, register, logout, continueAsGuest, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}