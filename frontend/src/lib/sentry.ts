import * as Sentry from '@sentry/nextjs';

export interface SentryCaptureContext {
  component?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

/** Public DSN — optional; Sentry is a no-op when unset. */
export function getSentryDsn(): string | undefined {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();
  return dsn || undefined;
}

export function getSentryEnvironment(): string {
  return (
    process.env.NEXT_PUBLIC_ENVIRONMENT ||
    process.env.NODE_ENV ||
    'development'
  );
}

export function getSentryRelease(): string | undefined {
  return (
    process.env.SENTRY_RELEASE ||
    process.env.NEXT_PUBLIC_SENTRY_RELEASE ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    `kshetranetra-frontend@0.1.0`
  );
}

/** Disabled in tests and when DSN is unset. */
export function isSentryEnabled(): boolean {
  if (!getSentryDsn()) {
    return false;
  }
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  if (process.env.JEST_WORKER_ID !== undefined) {
    return false;
  }
  return true;
}

export function initSentry(): void {
  if (!isSentryEnabled()) {
    return;
  }

  const environment = getSentryEnvironment();
  const isProduction = environment === 'production' || process.env.NODE_ENV === 'production';

  Sentry.init({
    dsn: getSentryDsn(),
    environment,
    release: getSentryRelease(),
    tracesSampleRate: isProduction ? 0.1 : 0,
    sendDefaultPii: false,
  });
}

export function captureException(
  error: unknown,
  context?: SentryCaptureContext,
): void {
  if (!isSentryEnabled()) {
    return;
  }

  try {
    Sentry.withScope((scope) => {
      if (context?.component) {
        scope.setTag('component', context.component);
      }
      if (context?.tags) {
        Object.entries(context.tags).forEach(([key, value]) => {
          scope.setTag(key, value);
        });
      }
      if (context?.extra) {
        Object.entries(context.extra).forEach(([key, value]) => {
          scope.setExtra(key, value);
        });
      }
      Sentry.captureException(error);
    });
  } catch {
    // Never let observability break the app.
  }
}