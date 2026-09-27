"""Security headers for production-facing deployments."""

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

# Content-Security-Policy:
#   - default-src 'self'         : only same-origin by default
#   - style-src 'self' 'unsafe-inline': Next.js injects inline styles at runtime
#     TODO: Replace 'unsafe-inline' with a nonce/hash once Next.js nonce support is wired in.
#   - img-src 'self' data:       : allow data-URI images (avatars, icons)
#   - connect-src 'self' wss:    : allow WebSocket connections (real-time features)
#   - font-src 'self'            : fonts from same origin only
#   - object-src 'none'          : no plugins
#   - frame-ancestors 'none'     : belt-and-suspenders with X-Frame-Options: DENY
_CSP = (
    "default-src 'self'; "
    "base-uri 'self'; "
    "form-action 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob: https:; "
    "media-src 'self' blob: https:; "
    "connect-src 'self' wss:; "
    "font-src 'self'; "
    "object-src 'none'; "
    "frame-ancestors 'none'"
)

_PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()"


def _is_production() -> bool:
    from app.config import settings

    return settings.environment.strip().lower() == "production"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Appends security headers to every outgoing response.

    Headers are set unconditionally to prevent downstream code from
    weakening the policy. HSTS is only emitted on HTTPS to avoid
    poisoning plain-HTTP responses during development.
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Content-Security-Policy"] = _CSP
        response.headers["Permissions-Policy"] = _PERMISSIONS_POLICY
        # Behind a TLS-terminating proxy the app sees plain http, so production
        # always emits HSTS rather than trusting the request scheme.
        if request.url.scheme == "https" or _is_production():
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )
        return response
