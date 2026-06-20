'use client';

import { useState, useCallback, useEffect } from 'react';
import { AuthManager, AuthUser, authFetchApi } from '@/lib/auth';
import { fetchApi } from '@/lib/api';

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData extends LoginCredentials {
  display_name?: string;
  password_confirm?: string;
}

interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
    isAuthenticated: false,
  });

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = AuthManager.getToken();
      if (!token) {
        setState({
          user: null,
          loading: false,
          error: null,
          isAuthenticated: false,
        });
        return;
      }

      try {
        const user = await authFetchApi<AuthUser>('/api/auth/me');
        AuthManager.setUser(user);
        setState({
          user,
          loading: false,
          error: null,
          isAuthenticated: true,
        });
      } catch (err) {
        AuthManager.removeToken();
        setState({
          user: null,
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to verify session',
          isAuthenticated: false,
        });
      }
    };

    checkAuth();
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await fetchApi<AuthTokenResponse>('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      AuthManager.setToken(response.access_token);
      const user = await authFetchApi<AuthUser>('/api/auth/me');
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
      });

      return true;
    } catch (err) {
      AuthManager.removeToken();
      const error = err instanceof Error ? err.message : 'Login failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const response = await fetchApi<AuthTokenResponse>('/api/auth/register', {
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

      AuthManager.setToken(response.access_token);
      const user = await authFetchApi<AuthUser>('/api/auth/me');
      AuthManager.setUser(user);

      setState({
        user,
        loading: false,
        error: null,
        isAuthenticated: true,
      });

      return true;
    } catch (err) {
      AuthManager.removeToken();
      const error = err instanceof Error ? err.message : 'Registration failed';
      setState((prev) => ({ ...prev, loading: false, error }));
      return false;
    }
  }, []);

  const logout = useCallback(() => {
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
