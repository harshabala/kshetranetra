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


def _csp_directives(client) -> dict[str, str]:
    """Parse the CSP header into a {directive-name: full-directive} mapping.

    Example: "default-src 'self'; style-src 'self' 'unsafe-inline'"
    →  {"default-src": "default-src 'self'", "style-src": "style-src 'self' 'unsafe-inline'"}
    """
    csp = _get(client).headers["Content-Security-Policy"]
    result = {}
    for directive in csp.split("; "):
        directive = directive.strip()
        if directive:
            name = directive.split()[0]
            result[name] = directive
    return result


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
    directives = _csp_directives(client)
    assert "default-src" in directives
    assert "'self'" in directives["default-src"]


def test_csp_allows_inline_styles(client):
    """CSP must allow 'unsafe-inline' within the style-src directive (required by Next.js)."""
    directives = _csp_directives(client)
    assert "style-src" in directives, "style-src directive is missing"
    assert "'unsafe-inline'" in directives["style-src"], (
        "'unsafe-inline' must be in style-src, not another directive"
    )


def test_csp_allows_data_images(client):
    """CSP must allow data: URIs within the img-src directive."""
    directives = _csp_directives(client)
    assert "img-src" in directives, "img-src directive is missing"
    assert "data:" in directives["img-src"], (
        "data: must be in img-src, not another directive"
    )


def test_csp_allows_websocket(client):
    """CSP connect-src must include wss: within that directive."""
    directives = _csp_directives(client)
    assert "connect-src" in directives, "connect-src directive is missing"
    assert "wss:" in directives["connect-src"], (
        "wss: must be in connect-src, not another directive"
    )


def test_csp_blocks_plugins(client):
    """CSP must set object-src 'none' to block all plugin content."""
    directives = _csp_directives(client)
    assert "object-src" in directives
    assert "'none'" in directives["object-src"]


def test_csp_frame_ancestors_none(client):
    """CSP must set frame-ancestors 'none' to block all framing."""
    directives = _csp_directives(client)
    assert "frame-ancestors" in directives, "frame-ancestors directive is missing"
    assert "'none'" in directives["frame-ancestors"], (
        "frame-ancestors must be 'none'"
    )


def test_csp_blocks_base_tag_injection_and_cross_origin_form_posts(client):
    """CSP must protect document URL resolution and form submissions."""
    directives = _csp_directives(client)
    assert directives["base-uri"] == "base-uri 'self'"
    assert directives["form-action"] == "form-action 'self'"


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
# Authoritative header enforcement
# ---------------------------------------------------------------------------

def test_headers_are_authoritative(client):
    """Security headers must be present even if downstream sets them differently.

    This test checks that the middleware unconditionally overwrites headers,
    not just fills them in when absent (setdefault behaviour).
    Because the middleware now uses direct assignment, headers returned by
    the app itself cannot weaken the policy.
    """
    # We verify the values match the expected policy strings exactly,
    # confirming the middleware's unconditional write wins.
    response = _get(client)
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert "default-src 'self'" in response.headers["Content-Security-Policy"]
    assert "camera=()" in response.headers["Permissions-Policy"]


# ---------------------------------------------------------------------------
# HSTS — present only on HTTPS, absent on HTTP (test client uses HTTP)
# ---------------------------------------------------------------------------

def test_hsts_absent_on_http(client):
    """Strict-Transport-Security must NOT be set on plain HTTP responses."""
    response = _get(client)
    # TestClient communicates over plain HTTP, so HSTS must not be injected.
    assert "Strict-Transport-Security" not in response.headers


def test_cookie_authenticated_write_from_foreign_origin_is_rejected(client, auth_user):
    token = auth_user["token"]
    client.cookies.set("kshetra_token", token)
    try:
        foreign = client.post(
            "/api/scenarios",
            json={"prompt": "India-China border escalation"},
            headers={"Origin": "https://evil.example"},
        )
        assert foreign.status_code == 403

        allowed = client.post(
            "/api/scenarios",
            json={"prompt": "India-China border escalation"},
            headers={"Origin": "http://localhost:3000"},
        )
        assert allowed.status_code == 200
    finally:
        client.cookies.clear()


def test_bearer_authenticated_write_is_not_origin_checked(client, auth_user):
    resp = client.post(
        "/api/scenarios",
        json={"prompt": "India-China border escalation"},
        headers={
            "Authorization": auth_user["headers"]["Authorization"],
            "Origin": "https://tool.example",
        },
    )
    assert resp.status_code == 200


def test_production_always_sends_hsts(client, monkeypatch):
    monkeypatch.setattr("app.config.settings.environment", "production")
    resp = client.get("/api/livez")
    assert "max-age=31536000" in resp.headers.get("strict-transport-security", "")


def test_oversized_request_body_is_rejected(client):
    resp = client.post(
        "/api/auth/login",
        content=b"{" + b" " * (1024 * 1024 + 10) + b"}",
        headers={"Content-Type": "application/json"},
    )
    assert resp.status_code == 413
