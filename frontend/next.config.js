/** @type {import('next').NextConfig} */
// BACKEND_URL: server-side proxy target (use http://backend:8000 in Docker).
// NEXT_PUBLIC_API_URL: browser-facing API host when not using same-origin rewrites.
const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const { getCodexRedirects, getCodexRewrites } = require('./codex-routes.mjs');
const { getSecurityHeaders } = require('./security-headers');

const hasSentryDsn = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim());

const nextConfig = {
  outputFileTracingRoot: __dirname,
  async headers() {
    return getSecurityHeaders();
  },
  async redirects() {
    return getCodexRedirects();
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      ...getCodexRewrites(),
    ];
  },
};

if (!hasSentryDsn) {
  module.exports = nextConfig;
} else {
  const { withSentryConfig } = require('@sentry/nextjs');

  const sentryBuildOptions = {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    silent: !process.env.CI,
    widenClientFileUpload: true,
    disableLogger: true,
    automaticVercelMonitors: false,
    sourcemaps: {
      deleteSourcemapsAfterUpload: true,
    },
    release: {
      name:
        process.env.SENTRY_RELEASE ||
        process.env.NEXT_PUBLIC_SENTRY_RELEASE ||
        process.env.VERCEL_GIT_COMMIT_SHA,
    },
  };

  module.exports = withSentryConfig(nextConfig, sentryBuildOptions);
}
