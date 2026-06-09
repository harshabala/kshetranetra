import * as Sentry from '@sentry/nextjs';
import {
  captureException,
  getSentryDsn,
  getSentryEnvironment,
  getSentryRelease,
  initSentry,
  isSentryEnabled,
} from '../sentry';

jest.mock('@sentry/nextjs', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  withScope: jest.fn((callback: (scope: {
    setTag: jest.Mock;
    setExtra: jest.Mock;
  }) => void) => {
    callback({
      setTag: jest.fn(),
      setExtra: jest.fn(),
    });
  }),
}));

describe('sentry', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      JEST_WORKER_ID: '1',
    } as NodeJS.ProcessEnv;
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('getSentryDsn', () => {
    it('returns undefined when DSN is unset', () => {
      expect(getSentryDsn()).toBeUndefined();
    });

    it('returns trimmed DSN when set', () => {
      process.env.NEXT_PUBLIC_SENTRY_DSN = '  https://example@o0.ingest.sentry.io/0  ';
      expect(getSentryDsn()).toBe('https://example@o0.ingest.sentry.io/0');
    });
  });

  describe('isSentryEnabled', () => {
    it('returns false when DSN is unset', () => {
      expect(isSentryEnabled()).toBe(false);
    });

    it('returns false in test env even when DSN is set', () => {
      process.env.NEXT_PUBLIC_SENTRY_DSN = 'https://example@o0.ingest.sentry.io/0';
      expect(isSentryEnabled()).toBe(false);
    });

    it('returns true when DSN is set outside test env', () => {
      const { JEST_WORKER_ID: _worker, ...envWithoutJest } = originalEnv;
      process.env = {
        ...envWithoutJest,
        NEXT_PUBLIC_SENTRY_DSN: 'https://example@o0.ingest.sentry.io/0',
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv;
      expect(isSentryEnabled()).toBe(true);
    });
  });

  describe('getSentryEnvironment', () => {
    it('prefers NEXT_PUBLIC_ENVIRONMENT', () => {
      process.env = {
        ...originalEnv,
        NEXT_PUBLIC_ENVIRONMENT: 'staging',
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv;
      expect(getSentryEnvironment()).toBe('staging');
    });
  });

  describe('getSentryRelease', () => {
    it('prefers SENTRY_RELEASE', () => {
      process.env.SENTRY_RELEASE = 'release-123';
      expect(getSentryRelease()).toBe('release-123');
    });
  });

  describe('initSentry', () => {
    it('does not initialize when disabled', () => {
      initSentry();
      expect(Sentry.init).not.toHaveBeenCalled();
    });

    it('initializes when DSN is set in production', () => {
      const { JEST_WORKER_ID: _worker, ...envWithoutJest } = originalEnv;
      process.env = {
        ...envWithoutJest,
        NEXT_PUBLIC_SENTRY_DSN: 'https://example@o0.ingest.sentry.io/0',
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv;

      initSentry();

      expect(Sentry.init).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: 'https://example@o0.ingest.sentry.io/0',
          release: expect.any(String),
        }),
      );
    });
  });

  describe('captureException', () => {
    it('is a no-op when disabled', () => {
      captureException(new Error('test'));
      expect(Sentry.captureException).not.toHaveBeenCalled();
    });

    it('captures when enabled', () => {
      const { JEST_WORKER_ID: _worker, ...envWithoutJest } = originalEnv;
      process.env = {
        ...envWithoutJest,
        NEXT_PUBLIC_SENTRY_DSN: 'https://example@o0.ingest.sentry.io/0',
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv;

      const error = new Error('boom');
      captureException(error, { component: 'TestComponent' });

      expect(Sentry.withScope).toHaveBeenCalled();
      expect(Sentry.captureException).toHaveBeenCalledWith(error);
    });
  });
});