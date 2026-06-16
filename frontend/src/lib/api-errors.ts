export type ApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'ENGINE_NOT_CONFIGURED'
  | 'LLM_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'INVALID_SCENE'
  | 'NETWORK'
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(message: string, code: ApiErrorCode, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function isRateLimitMessage(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('rate limit') ||
    lower.includes('ratelimit') ||
    lower.includes('quota') ||
    lower.includes('429') ||
    lower.includes('resource exhausted')
  );
}

function isInvalidSceneMessage(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('invalid scene') ||
    lower.includes('scene validation') ||
    lower.includes('could not generate this turn') ||
    (lower.includes('validate') && lower.includes('scene'))
  );
}

function isAccountLockoutMessage(msg: string): boolean {
  return /locked/i.test(msg);
}

export function classifyHttpError(status: number, detail?: string): ApiError {
  const msg = detail || `Request failed (${status})`;
  if (status === 401) return new ApiError('Sign in required to access this resource.', 'AUTH_REQUIRED', status);
  if (status === 403) {
    if (isAccountLockoutMessage(msg)) {
      return new ApiError(msg, 'FORBIDDEN', status);
    }
    return new ApiError(msg, 'FORBIDDEN', status);
  }
  if (status === 404) return new ApiError(msg, 'NOT_FOUND', status);
  if (status === 429 || isRateLimitMessage(msg)) {
    if (isAccountLockoutMessage(msg)) {
      return new ApiError(msg, 'RATE_LIMITED', status);
    }
    return new ApiError(
      'Simulation engine is rate limited. Wait a moment and retry, or switch models in Settings.',
      'RATE_LIMITED',
      status || 429
    );
  }
  if (status === 503) return new ApiError('Simulation engine unavailable. Check LLM configuration.', 'LLM_UNAVAILABLE', status);
  if (status === 502) {
    const short = msg.length > 220 ? `${msg.slice(0, 220)}…` : msg;
    if (isInvalidSceneMessage(short)) {
      return new ApiError(
        'Game engine could not generate this turn. Retry or switch LLM provider.',
        'INVALID_SCENE',
        status
      );
    }
    if (isRateLimitMessage(short)) {
      return new ApiError(
        'Simulation engine is rate limited. Wait a moment and retry.',
        'RATE_LIMITED',
        status
      );
    }
    return new ApiError(short || 'Upstream service error. Try again shortly.', 'LLM_UNAVAILABLE', status);
  }
  if (status >= 500) return new ApiError('Server error. Try again shortly.', 'UNKNOWN', status);
  return new ApiError(msg, 'UNKNOWN', status);
}

/** Classify wargame UI errors from strings or ApiError instances. */
export function classifyWargameError(err: string | ApiError): ApiError {
  if (isApiError(err)) return err;
  const msg = err;
  const lower = msg.toLowerCase();
  if (lower.includes('sign in') || lower.includes('401')) {
    return new ApiError(msg, 'AUTH_REQUIRED', 401);
  }
  if (isRateLimitMessage(msg)) {
    return new ApiError(msg, 'RATE_LIMITED', 429);
  }
  if (isInvalidSceneMessage(msg)) {
    return new ApiError(msg, 'INVALID_SCENE', 502);
  }
  if (
    lower.includes('engine') ||
    lower.includes('llm') ||
    lower.includes('unavailable') ||
    lower.includes('unreachable')
  ) {
    return new ApiError(msg, 'LLM_UNAVAILABLE', 503);
  }
  return new ApiError(msg, 'UNKNOWN', 0);
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/** Safe string for inline UI when error may be ApiError */
export function formatApiError(err: string | ApiError | null): string | null {
  if (!err) return null;
  return isApiError(err) ? err.message : err;
}