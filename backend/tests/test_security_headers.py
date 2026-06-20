"""Tests for SecurityHeadersMiddleware — verifies every response carries the
required security headers introduced in B5.2.

Uses the same TestClient fixture established in conftest.py and follows the
pattern from test_health.py (fixture-based, no class boilerplate).
"""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get(client):
    """Make a simple GET that goes through the full middleware stack."""
    return client.get("/api/livez")


# ---------------------------------------------------------------------------
# Legacy / pre-existing headers
# ---------------------------------------------------------------------------

def test_x_content_type_options_present(client):
    """X-Content-Type-Options must be 'nosniff' on every response."""
    response = _get(client)
    assert response.headers.get("X-Content-Type-Options") == "nosniff"


def test_x_frame_options_present(client):
    """X-Frame-Options must be 'DENY' on every response."""
    response = _get(client)
    assert response.headers.get("X-Frame-Options") == "DENY"


def test_referrer_policy_present(client):
    """Referrer-Policy must be strict-origin-when-cross-origin."""
    response = _get(client)
    assert response.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"


def test_x_xss_protection_present(client):
    """X-XSS-Protection must be '0' (disables broken browser heuristic)."""
    response = _get(client)
    assert response.headers.get("X-XSS-Protection") == "0"


# ---------------------------------------------------------------------------
# New headers — Content-Security-Policy
# ---------------------------------------------------------------------------

def test_csp_header_present(client):
    """Content-Security-Policy header must be present on every response."""
    response = _get(client)
    assert "Content-Security-Policy" in response.headers, (
        "CSP header is missing from the response"
    )


def test_csp_has_default_src_self(client):
    """CSP must set default-src to 'self'."""
    csp = _get(client).headers["Content-Security-Policy"]
    assert "default-src 'self'" in csp


def test_csp_allows_inline_styles(client):
    """CSP must allow 'unsafe-inline' for style-src (required by Next.js)."""
    csp = _get(client).headers["Content-Security-Policy"]
    assert "style-src" in csp and "'unsafe-inline'" in csp


def test_csp_allows_data_images(client):
    """CSP must allow data: URIs in img-src (used for inline images / avatars)."""
    csp = _get(client).headers["Content-Security-Policy"]
    assert "img-src" in csp and "data:" in csp


def test_csp_allows_websocket(client):
    """CSP connect-src must include wss: to permit WebSocket connections."""
    csp = _get(client).headers["Content-Security-Policy"]
    assert "connect-src" in csp and "wss:" in csp


def test_csp_blocks_plugins(client):
    """CSP must set object-src 'none' to block all plugin content."""
    csp = _get(client).headers["Content-Security-Policy"]
    assert "object-src 'none'" in csp


# ---------------------------------------------------------------------------
# New headers — Permissions-Policy
# ---------------------------------------------------------------------------

def test_permissions_policy_present(client):
    """Permissions-Policy header must be present on every response."""
    response = _get(client)
    assert "Permissions-Policy" in response.headers, (
        "Permissions-Policy header is missing from the response"
    )


def test_permissions_policy_disables_camera(client):
    """Permissions-Policy must disable camera access."""
    policy = _get(client).headers["Permissions-Policy"]
    assert "camera=()" in policy


def test_permissions_policy_disables_microphone(client):
    """Permissions-Policy must disable microphone access."""
    policy = _get(client).headers["Permissions-Policy"]
    assert "microphone=()" in policy


def test_permissions_policy_disables_geolocation(client):
    """Permissions-Policy must disable geolocation access."""
    policy = _get(client).headers["Permissions-Policy"]
    assert "geolocation=()" in policy


# ---------------------------------------------------------------------------
# HSTS — present only on HTTPS, absent on HTTP (test client uses HTTP)
# ---------------------------------------------------------------------------

def test_hsts_absent_on_http(client):
    """Strict-Transport-Security must NOT be set on plain HTTP responses."""
    response = _get(client)
    # TestClient communicates over plain HTTP, so HSTS must not be injected.
    assert "Strict-Transport-Security" not in response.headers
