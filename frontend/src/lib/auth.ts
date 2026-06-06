import { fetchApi } from './api';
import { log } from './logger';

const TOKEN_KEY = 'kshetra_token';
const USER_KEY = 'kshetra_user';

export interface AuthUser {
  id: string;
  email: string;
  display_name?: string;
  role: string;
}

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';

export function getWebSocketUrl(path: string, token: string | null = null): string {
  if (!token) {
    return `${WS_BASE}${path}`;
  }
  return `${WS_BASE}${path}?token=${encodeURIComponent(token)}`;
}

export class AuthManager {
  /** WebSocket-only: JWT kept in localStorage for WS query-param auth (cookies are not sent over WS). */
  static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  /** Store token for WebSocket use when login/register JSON still returns access_token. */
  static setToken(token: string, meta?: { email?: string }): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, token);
    if (meta?.email) {
      log.info('auth', 'login success', { email: meta.email });
    }
  }

  static removeToken(reason: 'logout' | 'expired' = 'logout'): void {
    if (typeof window === 'undefined') return;
    if (reason === 'expired') {
      log.warn('auth', 'token expired or invalid — redirecting to login');
    } else {
      log.info('auth', 'logout');
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  static isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return this.getUser() !== null || this.getToken() !== null;
  }

  static getUser(): AuthUser | null {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  static setUser(user: AuthUser): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  static clearUser(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(USER_KEY);
  }
}

export async function authFetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  return fetchApi<T>(endpoint, options);
}