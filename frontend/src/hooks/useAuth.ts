'use client';

import { useState, useCallback, useEffect } from 'react';
import { AuthManager, AuthUser } from '@/lib/auth';
import { fetchApi } from '@/lib/api';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData extends LoginCredentials {
  display_name?: string;
  password_confirm?: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

interface TokenResponse {
  access_token: string;
  user_id: string;
  email: string;
  role?: string;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
    isAuthenticated: false,
  });

  // Verify session via HttpOnly cookie on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await fetchApi<AuthUser>('/api/auth/me');
        AuthManager.setUser(user);
        setState({
          user,
          loading: false,
          error: null,
          isAuthenticated: true,
        });
      } catch {
        AuthManager.removeToken('expired');
        setState({
          user: null,
          loading: false,
          error: null,
          isAuthenticated: false,
        });
      }
    };

    checkAuth();
  }, []);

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

      // Cookie is set by server; keep token in localStorage only for WebSocket auth
      if (response.access_token) {
        AuthManager.setToken(response.access_token, { email: response.email });
      }
      const user: AuthUser = {
        id: response.user_id,
        email: response.email,
        role: response.role ?? 'user',
      };
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
      });

      return true;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Login failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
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
        }),
      });

      if (response.access_token) {
        AuthManager.setToken(response.access_token, { email: response.email });
      }
      const user: AuthUser = {
        id: response.user_id,
        email: response.email,
        role: response.role ?? 'user',
      };
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
      });

      return true;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Registration failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetchApi('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session even if logout request fails
    }
    AuthManager.removeToken();
    setState({
      user: null,
      loading: false,
      error: null,
      isAuthenticated: false,
    });
  }, []);

  return {
    ...state,
    login,
    register,
    logout,
  };
}