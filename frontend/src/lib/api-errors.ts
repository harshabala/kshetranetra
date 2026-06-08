export type ApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'ENGINE_NOT_CONFIGURED'
  | 'LLM_UNAVAILABLE'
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

export function classifyHttpError(status: number, detail?: string): ApiError {
  const msg = detail || `Request failed (${status})`;
  if (status === 401) return new ApiError('Sign in required to access this resource.', 'AUTH_REQUIRED', status);
  if (status === 403) return new ApiError(msg, 'FORBIDDEN', status);
  if (status === 404) return new ApiError(msg, 'NOT_FOUND', status);
  if (status === 503) return new ApiError('Simulation engine unavailable. Check LLM configuration.', 'LLM_UNAVAILABLE', status);
  if (status === 502) {
    const short = msg.length > 220 ? `${msg.slice(0, 220)}…` : msg;
    return new ApiError(
      short.includes('validate') || short.includes('Scene')
        ? 'Game engine could not generate this turn. Retry or switch LLM provider.'
        : short || 'Upstream service error. Try again shortly.',
      'LLM_UNAVAILABLE',
      status
    );
  }
  if (status >= 500) return new ApiError('Server error. Try again shortly.', 'UNKNOWN', status);
  return new ApiError(msg, 'UNKNOWN', status);
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/** Safe string for inline UI when error may be ApiError */
export function formatApiError(err: string | ApiError | null): string | null {
  if (!err) return null;
  return isApiError(err) ? err.message : err;
}