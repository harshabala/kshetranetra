"""Safe-fetch client with SSRF protection, IP pinning, and redirect validation.

Ported and adapted from dharma-kavach/apps/api/app/services/ssrf.py.
Credits: dharma-kavach SSRF defense architecture.
"""

from __future__ import annotations

import ipaddress
import re
import socket
import typing
from urllib.parse import urljoin, urlparse
from typing import Any

import httpcore
import httpx
from httpcore import SOCKET_OPTION, NetworkStream
from httpcore._backends.sync import SyncBackend, SyncStream
from httpcore._exceptions import ConnectError, ConnectTimeout, ExceptionMapping, map_exceptions


class SSRFProtectionError(ValueError):
    """Raised when a URL or host violates SSRF safety rules."""


_BLOCKED_HOSTS = {
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "::1",
    "metadata.google.internal",
    "host.docker.internal",
}

_ALLOWED_PORTS = {443}

_ADDITIONAL_BLOCKED_NETWORKS = [
    ipaddress.ip_network("100.64.0.0/10"),  # Carrier-grade NAT (RFC 6598)
    ipaddress.ip_network("198.18.0.0/15"),  # Benchmarking (RFC 2544)
    ipaddress.ip_network("169.254.0.0/16"),  # Link-local / Cloud metadata (RFC 3927)
    ipaddress.ip_network("fd00::/8"),  # IPv6 Unique Local
    ipaddress.ip_network("10.0.0.0/8"),  # RFC 1918
    ipaddress.ip_network("172.16.0.0/12"),  # RFC 1918
    ipaddress.ip_network("192.168.0.0/16"),  # RFC 1918
    ipaddress.ip_network("127.0.0.0/8"),  # IPv4 Loopback
]


def is_ip_global(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """Return True if an IP is globally routable and not in private/reserved ranges."""
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        return is_ip_global(ip.ipv4_mapped)
    if (
        not ip.is_global
        or ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    ):
        return False
    for net in _ADDITIONAL_BLOCKED_NETWORKS:
        if ip in net:
            return False
    return True


def _numeric_host(host: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    """Parse numeric and dotted-decimal IP representations."""
    if host.isdigit():
        try:
            return ipaddress.ip_address(int(host))
        except ValueError:
            return None
    parts = host.split(".")
    if not parts or not all(p.isdigit() for p in parts) or len(parts) > 4:
        return None
    nums = [int(p) for p in parts]
    try:
        if len(nums) == 4:
            return ipaddress.IPv4Address(host)
        packed = 0
        for num in nums[:-1]:
            packed = (packed << 8) | num
        shift = 8 * (4 - len(nums) + 1)
        packed = (packed << shift) | nums[-1]
        return ipaddress.IPv4Address(packed)
    except (ValueError, ipaddress.AddressValueError):
        return None


def resolve_and_validate_host(
    host: str, port: int = 443
) -> list[ipaddress.IPv4Address | ipaddress.IPv6Address]:
    """Resolve a host to IP addresses and ensure all resolved IPs are globally routable."""
    lowered = host.lower().strip("[]")
    if not lowered or lowered in _BLOCKED_HOSTS:
        raise SSRFProtectionError(f"Blocked host: {host}")
    if lowered.endswith((".local", ".internal", ".localhost")):
        raise SSRFProtectionError(f"Blocked internal domain: {host}")
    if "." not in lowered and ":" not in lowered:
        raise SSRFProtectionError(f"Single-label host: {host}")

    if not re.search(r"[a-z]", lowered):
        numeric = _numeric_host(lowered)
        if numeric is not None:
            if not is_ip_global(numeric):
                raise SSRFProtectionError(f"Non-global numeric IP: {numeric}")
            return [numeric]

    try:
        ip = ipaddress.ip_address(lowered)
        if not is_ip_global(ip):
            raise SSRFProtectionError(f"Non-global literal IP: {ip}")
        return [ip]
    except ValueError:
        pass

    try:
        addr_info = socket.getaddrinfo(lowered, port, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise SSRFProtectionError(f"DNS resolution failed for {host}: {exc}") from exc

    resolved: list[ipaddress.IPv4Address | ipaddress.IPv6Address] = []
    for entry in addr_info:
        ip_str = entry[4][0]
        try:
            parsed_ip = ipaddress.ip_address(ip_str)
        except ValueError as exc:
            raise SSRFProtectionError(f"Invalid resolved IP '{ip_str}' for {host}") from exc
        if not is_ip_global(parsed_ip):
            raise SSRFProtectionError(f"Host {host} resolved to non-global IP: {parsed_ip}")
        if parsed_ip not in resolved:
            resolved.append(parsed_ip)

    if not resolved:
        raise SSRFProtectionError(f"Host {host} did not resolve to any IP addresses")
    return resolved


def validate_url(url: str, resolve_dns: bool = True) -> tuple[str, list[ipaddress.IPv4Address | ipaddress.IPv6Address]]:
    """Validate that a URL uses HTTPS, an allowed port, and resolves to a global IP."""
    if not isinstance(url, str) or not url.strip():
        raise SSRFProtectionError("URL must be a non-empty string")

    parsed = urlparse(url.strip())
    if parsed.scheme.lower() != "https":
        raise SSRFProtectionError(f"Only HTTPS URLs are permitted; got scheme '{parsed.scheme}'")

    port = parsed.port or 443
    if port not in _ALLOWED_PORTS:
        raise SSRFProtectionError(f"Disallowed port: {port}; only port 443 is permitted")

    host = (parsed.hostname or "").lower()
    if not host or host in _BLOCKED_HOSTS:
        raise SSRFProtectionError(f"Blocked host: {host}")
    if host.endswith((".local", ".internal", ".localhost")):
        raise SSRFProtectionError(f"Blocked internal domain: {host}")
    if "." not in host:
        raise SSRFProtectionError(f"Single-label host: {host}")

    resolved_ips: list[ipaddress.IPv4Address | ipaddress.IPv6Address] = []
    if resolve_dns:
        resolved_ips = resolve_and_validate_host(host, port)
    else:
        # Static check
        if not re.search(r"[a-z]", host):
            ip = _numeric_host(host)
            if ip is not None and not is_ip_global(ip):
                raise SSRFProtectionError(f"Non-global literal IP: {ip}")
        try:
            ip = ipaddress.ip_address(host)
            if not is_ip_global(ip):
                raise SSRFProtectionError(f"Non-global literal IP: {ip}")
        except ValueError:
            pass

    return url.strip(), resolved_ips


class PinningSyncBackend(SyncBackend):
    """SyncBackend that validates DNS results and pins TCP connections to verified global IPs."""

    def __init__(self, pinned_hosts: dict[str, str] | None = None) -> None:
        super().__init__()
        self.pinned_hosts = pinned_hosts or {}

    def connect_tcp(
        self,
        host: str,
        port: int,
        timeout: float | None = None,
        local_address: str | None = None,
        socket_options: typing.Iterable[SOCKET_OPTION] | None = None,
    ) -> NetworkStream:
        if socket_options is None:
            socket_options = []

        if host in self.pinned_hosts:
            target_ip = self.pinned_hosts[host]
        else:
            ips = resolve_and_validate_host(host, port)
            target_ip = str(ips[0])

        address = (target_ip, port)
        source_address = None if local_address is None else (local_address, 0)
        exc_map: ExceptionMapping = {
            socket.timeout: ConnectTimeout,
            OSError: ConnectError,
        }

        with map_exceptions(exc_map):
            sock = socket.create_connection(
                address,
                timeout,
                source_address=source_address,
            )
            for option in socket_options:
                sock.setsockopt(*option)
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        return SyncStream(sock)


def create_safe_client(
    timeout: float = 15.0,
    pinned_hosts: dict[str, str] | None = None,
    verify: bool = True,
) -> httpx.Client:
    """Create an httpx Client backed by PinningSyncBackend, with redirects disabled."""
    transport = httpx.HTTPTransport(verify=verify)
    backend = PinningSyncBackend(pinned_hosts=pinned_hosts)
    transport._pool = httpcore.ConnectionPool(
        ssl_context=transport._pool._ssl_context,
        network_backend=backend,
    )
    return httpx.Client(timeout=timeout, transport=transport, follow_redirects=False)


def safe_fetch_response(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    params: dict[str, Any] | None = None,
    timeout: float = 15.0,
    max_redirects: int = 5,
    verify: bool = True,
) -> httpx.Response:
    """Perform an HTTP request validating the URL and every redirect hop."""
    current_url = url
    headers_dict = dict(headers or {})

    for _ in range(max_redirects + 1):
        clean_url, resolved_ips = validate_url(current_url, resolve_dns=True)
        hostname = (urlparse(clean_url).hostname or "").lower()
        pinned = {hostname: str(resolved_ips[0])} if resolved_ips else {}

        with create_safe_client(timeout=timeout, pinned_hosts=pinned, verify=verify) as client:
            response = client.request(method, clean_url, headers=headers_dict, params=params)

        if response.is_redirect or response.status_code in {301, 302, 303, 307, 308}:
            location = response.headers.get("Location")
            if not location:
                return response
            next_url = urljoin(clean_url, location)
            # Re-check redirect hop before following
            validate_url(next_url, resolve_dns=True)
            current_url = next_url
            params = None  # query params only apply to initial request
            continue

        return response

    raise SSRFProtectionError(f"Exceeded maximum redirects ({max_redirects})")


def safe_fetch_text(url: str, timeout: float = 15.0, headers: dict[str, str] | None = None) -> str:
    """Safely fetch response body text over HTTPS."""
    response = safe_fetch_response(url, method="GET", timeout=timeout, headers=headers)
    response.raise_for_status()
    return response.text


def safe_fetch_bytes(url: str, timeout: float = 120.0, headers: dict[str, str] | None = None) -> bytes:
    """Safely fetch response body bytes over HTTPS."""
    response = safe_fetch_response(url, method="GET", timeout=timeout, headers=headers)
    response.raise_for_status()
    return response.content


def safe_fetch_json(
    url: str,
    params: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    timeout: float = 15.0,
) -> Any:
    """Safely fetch and parse JSON over HTTPS."""
    response = safe_fetch_response(url, method="GET", params=params, headers=headers, timeout=timeout)
    response.raise_for_status()
    return response.json()
