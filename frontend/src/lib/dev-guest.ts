import type { AuthUser } from './auth';

export const DEV_GUEST_USER: AuthUser = {
  id: 'dev-guest',
  email: 'guest@local.dev',
  display_name: 'Guest Analyst',
  role: 'guest',
};

/** Local-only bypass while auth/backend is being fixed. Disabled in production builds. */
export function isDevGuestModeEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DEV_GUEST_MODE === 'false') return false;
  if (process.env.NEXT_PUBLIC_DEV_GUEST_MODE === 'true') return true;
  return process.env.NODE_ENV === 'development';
}