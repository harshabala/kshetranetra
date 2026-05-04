import { fetchApi } from './api';

const TOKEN_KEY = 'kshetra_token';
const USER_KEY = 'kshetra_user';

export interface AuthUser {
  id: string;
  email: string;
  display_name?: string;
  role: string;
}

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';

export function getWebSocketUrl(path: string, token: string | null): string {
  if (!token) {
    throw new Error('No authentication token found');
  }
  return `${WS_BASE}${path}?token=${encodeURIComponent(token)}`;
}

export class AuthManager {
  static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  static setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, token);
  }

  static removeToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  static isAuthenticated(): boolean {
    return this.getToken() !== null;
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
  const token = AuthManager.getToken();
  
  if (!token) {
    throw new Error('No authentication token found');
  }

  return fetchApi<T>(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
    },
  });
}
