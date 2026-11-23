/**
 * Security headers configuration (SEC-KN-02).
 */

const isReportOnly = process.env.CSP_REPORT_ONLY === 'true';

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: ws: wss:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

const cspHeader = cspDirectives.join('; ');

const securityHeaders = [
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: isReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy',
    value: cspHeader,
  },
];

function getSecurityHeaders() {
  return [
    {
      source: '/:path*',
      headers: securityHeaders,
    },
  ];
}

module.exports = {
  cspDirectives,
  cspHeader,
  securityHeaders,
  getSecurityHeaders,
};
