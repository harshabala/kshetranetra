import { ApiError, classifyHttpError, formatApiError, isApiError } from '@/lib/api-errors';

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
});