"""Security headers for production-facing deployments."""

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

# Content-Security-Policy:
#   - default-src 'self'         : only same-origin by default
#   - style-src 'self' 'unsafe-inline': Next.js injects inline styles at runtime
#   - img-src 'self' data:       : allow data-URI images (avatars, icons)
#   - connect-src 'self' wss:    : allow WebSocket connections (real-time features)
#   - font-src 'self'            : fonts from same origin only
#   - object-src 'none'          : no plugins
#   - frame-ancestors 'none'     : belt-and-suspenders with X-Frame-Options: DENY
_CSP = (
    "default-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; "
    "connect-src 'self' wss:; "
    "font-src 'self'; "
    "object-src 'none'; "
    "frame-ancestors 'none'"
)

_PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-XSS-Protection", "0")
        response.headers.setdefault("Content-Security-Policy", _CSP)
        response.headers.setdefault("Permissions-Policy", _PERMISSIONS_POLICY)
        if request.url.scheme == "https":
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        return response