/**
 * @jest-environment node
 */
// Security test for Next.js security headers (SEC-KN-02).

const { getSecurityHeaders } = require('../../../security-headers');

describe('SEC-KN-02: Next.js security headers in next.config.js', () => {
  it('defines getSecurityHeaders() returning required security headers', () => {
    expect(typeof getSecurityHeaders).toBe('function');

    const headersList = getSecurityHeaders();
    expect(Array.isArray(headersList)).toBe(true);

    const rootConfig = headersList.find((entry: { source: string }) => entry.source === '/:path*');
    expect(rootConfig).toBeDefined();

    const headersMap = Object.fromEntries(
      rootConfig.headers.map((h: { key: string; value: string }) => [h.key, h.value])
    );

    expect(headersMap['X-Content-Type-Options']).toBe('nosniff');
    expect(headersMap['X-Frame-Options']).toBe('DENY');
    expect(headersMap['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headersMap['Content-Security-Policy']).toBeDefined();
    expect(headersMap['Content-Security-Policy']).toContain("default-src 'self'");
    expect(headersMap['Content-Security-Policy']).toContain("object-src 'none'");
    expect(headersMap['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  });
});
