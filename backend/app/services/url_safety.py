"""SSRF guards for user-configured outbound HTTP(S) endpoints."""

from __future__ import annotations

import ipaddress
import os
import socket
from urllib.parse import urlparse

_BLOCKED_HOSTNAME_SUFFIXES = (".internal", ".local", ".localhost")
_BLOCKED_LITERAL_HOSTS = frozenset(
    {
        "localhost",
        "metadata",
        "metadata.google.internal",
        "kubernetes.default",
        "kubernetes.default.svc",
    }
)


class UnsafeURLError(ValueError):
    """Raised when a URL points at a private, loopback, or metadata address."""


def _normalize_host(host: str) -> str:
    host = host.strip().lower()
    if host.startswith("[") and host.endswith("]"):
        host = host[1:-1]
    return host


def _is_localhost_host(host: str) -> bool:
    host = _normalize_host(host)
    if host in {"localhost", "127.0.0.1", "::1", "0.0.0.0"}:
        return True
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_loopback
    except ValueError:
        return False


def _hostname_blocked(host: str) -> str | None:
    host = _normalize_host(host)
    if not host:
        return "missing hostname"
    if host in _BLOCKED_LITERAL_HOSTS:
        return f"blocked hostname: {host}"
    for suffix in _BLOCKED_HOSTNAME_SUFFIXES:
        bare = suffix.lstrip(".")
        if host == bare or host.endswith(suffix):
            return f"blocked hostname suffix: {suffix}"
    return None


def _ip_blocked(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> str | None:
    if ip == ipaddress.ip_address("169.254.169.254"):
        return "cloud metadata IP address"
    if ip.is_loopback:
        return "loopback IP address"
    if ip.is_link_local:
        return "link-local IP address"
    if ip.is_private:
        return "private IP address"
    if ip.is_multicast or ip.is_reserved or ip.is_unspecified:
        return "non-routable IP address"
    return None


def _resolve_host_ips(host: str) -> list[ipaddress.IPv4Address | ipaddress.IPv6Address]:
    try:
        infos = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise UnsafeURLError(f"cannot resolve hostname {host!r}: {exc}") from exc

    ips: list[ipaddress.IPv4Address | ipaddress.IPv6Address] = []
    seen: set[str] = set()
    for info in infos:
        sockaddr = info[4]
        if not sockaddr:
            continue
        ip_str = sockaddr[0]
        if ip_str in seen:
            continue
        seen.add(ip_str)
        ips.append(ipaddress.ip_address(ip_str))

    if not ips:
        raise UnsafeURLError(f"cannot resolve hostname {host!r}")
    return ips


def outbound_allowlist() -> frozenset[str]:
    """Hosts the operator explicitly trusts despite resolving privately.

    OUTBOUND_URL_ALLOWLIST is a comma-separated list of hostnames or
    host:port pairs (e.g. ``localhost:11434,ollama.internal``) for
    legitimately local providers such as a self-hosted Ollama. Entries skip
    the private/loopback/metadata checks and may use plain http.
    """
    raw = os.getenv("OUTBOUND_URL_ALLOWLIST", "")
    return frozenset(item.strip().lower() for item in raw.split(",") if item.strip())


def _is_allowlisted(host: str, port: int | None) -> bool:
    allow = outbound_allowlist()
    if not allow:
        return False
    host = _normalize_host(host)
    return host in allow or (port is not None and f"{host}:{port}" in allow)


def _allow_http_localhost(override: bool | None) -> bool:
    if override is not None:
        return override
    return os.getenv("ENVIRONMENT", "development").strip().lower() == "development"


def validate_outbound_url(
    url: str,
    *,
    allow_http_localhost: bool | None = None,
) -> str:
    """Return a normalized URL or raise UnsafeURLError for SSRF-prone targets."""
    cleaned = (url or "").strip()
    if not cleaned:
        raise UnsafeURLError("URL is required")

    parsed = urlparse(cleaned)
    if not parsed.scheme or not parsed.netloc:
        raise UnsafeURLError("URL must include scheme and host")

    scheme = parsed.scheme.lower()
    host = parsed.hostname
    if not host:
        raise UnsafeURLError("URL must include hostname")

    allow_local_http = _allow_http_localhost(allow_http_localhost)

    try:
        port = parsed.port
    except ValueError as exc:
        raise UnsafeURLError("invalid port") from exc
    if scheme in {"http", "https"} and _is_allowlisted(host, port):
        return cleaned.rstrip("/")

    if scheme not in {"https", "http"}:
        raise UnsafeURLError(f"unsupported URL scheme: {scheme}")

    if scheme == "http":
        if allow_local_http and _is_localhost_host(host):
            return cleaned.rstrip("/")
        raise UnsafeURLError(
            "only https URLs are allowed (http permitted for localhost in development)"
        )

    blocked_host_reason = _hostname_blocked(host)
    if blocked_host_reason:
        raise UnsafeURLError(blocked_host_reason)

    try:
        ip = ipaddress.ip_address(_normalize_host(host))
        reason = _ip_blocked(ip)
        if reason:
            raise UnsafeURLError(reason)
        return cleaned.rstrip("/")
    except ValueError:
        pass

    for ip in _resolve_host_ips(host):
        reason = _ip_blocked(ip)
        if reason:
            raise UnsafeURLError(f"{reason} ({ip})")

    return cleaned.rstrip("/")

def assert_safe_outbound_url(url: str | None) -> None:
    """Re-validate a configured endpoint immediately before connecting to it.

    Saved URLs are validated when stored, but a hostname can later be
    re-pointed (DNS rebinding) at a private, loopback, link-local or metadata
    address. Resolving again right before each outbound call closes that gap
    for everything except the few milliseconds between this check and the
    HTTP client's own lookup.
    """
    if url and str(url).strip():
        validate_outbound_url(str(url).strip())
