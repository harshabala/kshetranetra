import { fetchApi } from './api';
import { DEV_GUEST_USER, isDevGuestModeEnabled } from './dev-guest';
import { log } from './logger';
import { opsLog } from './ops-log';

interface GuestTokenResponse {
  user_id: string;
  email: string;
  role?: string;
}

/** Pre-cookie builds stored the JWT here; only ever removed now. */
const LEGACY_TOKEN_KEY = 'kshetra_token';
const USER_KEY = 'kshetra_user';
const GUEST_KEY = 'kshetra_guest';
export const AUTH_CHANGE_EVENT = 'kshetra-auth-change';

function notifyAuthChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

function hadStoredSession(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    localStorage.getItem(LEGACY_TOKEN_KEY) !== null ||
    localStorage.getItem(USER_KEY) !== null ||
    localStorage.getItem(GUEST_KEY) === '1'
  );
}

export interface AuthUser {
  id: string;
  email: string;
  display_name?: string;
  role: string;
  email_verified?: boolean;
  pending_email?: string | null;
}

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';

interface WebSocketTicketResponse {
  ticket: string;
  expires_in: number;
}

/**
 * Build an authenticated WebSocket URL.
 *
 * Sockets never carry the JWT: the server issues a single-use ticket that
 * expires in ~30 seconds (POST /api/auth/ws-ticket, authenticated by the
 * HttpOnly cookie), and the socket redeems it on connect.
 */
export async function getWebSocketTicketUrl(path: string): Promise<string> {
  const { ticket } = await fetchApi<WebSocketTicketResponse>('/api/auth/ws-ticket', {
    method: 'POST',
  });
  return `${WS_BASE}${path}?ticket=${encodeURIComponent(ticket)}`;
}

export class AuthManager {
  static readonly AUTH_CHANGE_EVENT = AUTH_CHANGE_EVENT;

  /**
   * The JWT lives only in the HttpOnly `kshetra_token` cookie, so page scripts
   * (and any XSS) cannot read it. Older builds kept a copy in localStorage;
   * drop it on sight.
   */
  static purgeLegacyToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }

  /**
   * True when this browser believes it has a session (a signed-in user or a
   * dev guest). The server cookie is the authority: a 401 clears this.
   */
  static hasSession(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(USER_KEY) !== null || localStorage.getItem(GUEST_KEY) === '1';
  }

  static removeToken(reason: 'logout' | 'expired' = 'logout'): void {
    if (typeof window === 'undefined') return;
    const hadSession = hadStoredSession();
    if (reason === 'expired') {
      log.warn('auth', 'session expired or invalid — redirecting to login');
    } else {
      log.info('auth', 'logout');
    }
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(GUEST_KEY);
    if (hadSession) notifyAuthChange();
  }

  static isGuestSession(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(GUEST_KEY) === '1';
  }

  static setGuestSession(user: AuthUser = DEV_GUEST_USER): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(GUEST_KEY, '1');
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    log.info('auth', 'dev guest session started');
    notifyAuthChange();
  }

  /**
   * Make sure a dev guest has a backend session. `force` mints a new guest
   * (a new, empty user) and is only for when the cookie is known to be gone.
   */
  static async ensureGuestBackendSession({ force = false }: { force?: boolean } = {}): Promise<boolean> {
    if (!isDevGuestModeEnabled()) return false;
    if (!force && this.isGuestSession() && this.getUser() !== null) return true;

    try {
      const response = await fetchApi<GuestTokenResponse>('/api/auth/dev-guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const user: AuthUser = {
        id: response.user_id,
        email: response.email,
        display_name: 'Guest Analyst',
        role: response.role ?? 'guest',
      };
      this.setGuestSession(user);
      opsLog.record({
        category: 'auth',
        level: 'success',
        action: 'AUTH_GUEST_OK',
        message: 'Guest backend session established',
        detail: { user_id: response.user_id },
      });
      return true;
    } catch (error) {
      log.error('auth', 'dev guest backend session failed', { error: String(error) });
      opsLog.record({
        category: 'auth',
        level: 'error',
        action: 'AUTH_GUEST_FAIL',
        message: 'Guest backend session failed',
        detail: { error: String(error) },
      });
      return false;
    }
  }

  static clearGuestSession(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(GUEST_KEY);
    notifyAuthChange();
  }

  static isAuthenticated(): boolean {
    return this.hasSession();
  }

  static getUser(): AuthUser | null {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  static setUser(user: AuthUser): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    notifyAuthChange();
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