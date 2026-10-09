"""Origin check for cookie-authenticated, state-changing requests.

The API accepts the HttpOnly ``kshetra_token`` cookie as well as Bearer
tokens. SameSite=Lax already stops classic cross-site form posts, but it does
not cover same-site sibling origins (e.g. another app on a subdomain) or
older browsers. Browsers always send ``Origin`` on cross-origin unsafe
requests, so rejecting cookie-authenticated writes from an origin outside the
configured CORS allow-list closes that gap without affecting API clients that
authenticate with a Bearer header (they cannot be driven by a third-party
page) or requests with no Origin at all (non-browser clients).
"""

from __future__ import annotations

from urllib.parse import urlparse

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

AUTH_COOKIE_NAME = "kshetra_token"
SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS", "TRACE"})


def _origin_of(value: str) -> str | None:
    parsed = urlparse(value)
    if not parsed.scheme or not parsed.netloc:
        return None
    return f"{parsed.scheme}://{parsed.netloc}".lower()


class CookieOriginCheckMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, allowed_origins: list[str]):
        super().__init__(app)
        self.allowed = {origin.rstrip("/").lower() for origin in allowed_origins}

    async def dispatch(self, request: Request, call_next) -> Response:
        if (
            request.method not in SAFE_METHODS
            and request.cookies.get(AUTH_COOKIE_NAME)
            and not request.headers.get("authorization")
        ):
            raw = request.headers.get("origin") or request.headers.get("referer")
            if raw and raw != "null":
                origin = _origin_of(raw)
                own_origin = f"{request.url.scheme}://{request.url.netloc}".lower()
                if origin is None or (origin not in self.allowed and origin != own_origin):
                    return JSONResponse(
                        status_code=403,
                        content={"detail": "Cross-origin request rejected"},
                    )
            elif raw == "null":
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Cross-origin request rejected"},
                )
        return await call_next(request)
