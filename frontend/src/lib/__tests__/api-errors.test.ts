import {
  ApiError,
  classifyHttpError,
  classifyWargameError,
  formatApiError,
  isApiError,
  resolveWargameRecovery,
} from '@/lib/api-errors';

describe('api-errors', () => {
  it('classifies HTTP status codes', () => {
    expect(classifyHttpError(401).code).toBe('AUTH_REQUIRED');
    expect(classifyHttpError(403).code).toBe('FORBIDDEN');
    expect(classifyHttpError(404).code).toBe('NOT_FOUND');
    expect(classifyHttpError(503).code).toBe('LLM_UNAVAILABLE');
    expect(classifyHttpError(500).code).toBe('UNKNOWN');
  });

  it('formatApiError handles ApiError and strings', () => {
    const err = new ApiError('test', 'FORBIDDEN', 403);
    expect(formatApiError(err)).toBe('test');
    expect(formatApiError('plain')).toBe('plain');
    expect(formatApiError(null)).toBeNull();
  });

  it('isApiError type guard', () => {
    expect(isApiError(new ApiError('x', 'UNKNOWN', 0))).toBe(true);
    expect(isApiError(new Error('x'))).toBe(false);
  });

  it('classifies rate limits and invalid scenes', () => {
    expect(classifyHttpError(429).code).toBe('RATE_LIMITED');
    expect(classifyHttpError(502, 'Scene validation failed').code).toBe('INVALID_SCENE');
    expect(classifyWargameError('Sign in required').code).toBe('AUTH_REQUIRED');
    expect(classifyWargameError('rate limit exceeded').code).toBe('RATE_LIMITED');
  });

  it('classifies auth expiry separately from sign-in required', () => {
    expect(classifyHttpError(401, 'JWT expired').code).toBe('AUTH_EXPIRED');
    expect(classifyWargameError('Session expired — sign in again').code).toBe('AUTH_EXPIRED');
  });

  it('maps wargame failures to one recovery CTA each', () => {
    expect(resolveWargameRecovery(classifyHttpError(503)).cta).toBe('settings');
    expect(resolveWargameRecovery(classifyHttpError(429)).ctaLabel).toBe('Retry');
    expect(resolveWargameRecovery(classifyHttpError(502, 'invalid scene payload')).cta).toBe('retry');
    expect(resolveWargameRecovery(classifyHttpError(401, 'token expired')).cta).toBe('signin');
    expect(resolveWargameRecovery(new ApiError('offline', 'NETWORK', 0)).title).toBe(
      'Engine unreachable'
    );
  });
});