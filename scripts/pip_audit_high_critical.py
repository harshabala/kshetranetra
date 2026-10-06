#!/usr/bin/env python3
"""Fail when pip-audit JSON report contains HIGH/CRITICAL vulnerabilities."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import Any

# HIGH/CRITICAL IDs with no upgrade that preserves JWT behavior.
# python-jose 3.5.0 is the latest release; ecdsa (its extra) has no planned
# Minerva fix. Replacing python-jose would change auth crypto. New IDs still fail.
ALLOWED_VULN_IDS = frozenset(
    {
        "PYSEC-2026-1325",  # ecdsa Minerva timing (CVE-2024-23342); no upstream patch
        "CVE-2024-23342",
        "GHSA-wj6h-64fc-37mp",
        "CVE-2026-85394",  # python-jose HMAC confusion through 3.5.0; no later release
        "GHSA-3qf3-8w2g-rqmx",
    }
)


def severity_from_osv(vuln_id: str) -> str | None:
    req = urllib.request.Request(
        f"https://api.osv.dev/v1/vulns/{vuln_id}",
        headers={"User-Agent": "kshetranetra-ci"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.load(resp)

    for item in data.get("severity", []):
        if item.get("type") != "CVSS_V3":
            continue
        score = float(str(item.get("score", "0")).split("/")[0])
        if score >= 9.0:
            return "CRITICAL"
        if score >= 7.0:
            return "HIGH"
        if score >= 4.0:
            return "MEDIUM"
        return "LOW"
    return None


def iter_dependencies(report: Any) -> list[dict[str, Any]]:
    """Normalize pip-audit JSON (object schema or legacy list) to dep dicts."""
    if isinstance(report, list):
        return [dep for dep in report if isinstance(dep, dict)]
    if isinstance(report, dict):
        deps = report.get("dependencies")
        if deps is None:
            deps = report.get("packages")
        if isinstance(deps, list):
            return [dep for dep in deps if isinstance(dep, dict)]
        if "name" in report and "vulns" in report:
            return [report]
        raise ValueError(
            "pip-audit JSON object has no 'dependencies' list "
            f"(keys: {sorted(report.keys())})"
        )
    raise ValueError(f"Unrecognized pip-audit JSON shape: {type(report).__name__}")


def _vuln_ids(vuln: dict[str, Any]) -> set[str]:
    ids: set[str] = set()
    vuln_id = vuln.get("id")
    if isinstance(vuln_id, str) and vuln_id:
        ids.add(vuln_id)
    aliases = vuln.get("aliases") or []
    if isinstance(aliases, list):
        for alias in aliases:
            if isinstance(alias, str) and alias:
                ids.add(alias)
    return ids


def collect_blocking(
    report: Any,
    *,
    severity_lookup: Callable[[str], str | None] = severity_from_osv,
    allowed_ids: Iterable[str] = ALLOWED_VULN_IDS,
) -> list[str]:
    allowed = frozenset(allowed_ids)
    blocking: list[str] = []
    seen: set[tuple[str, str, str]] = set()

    for dep in iter_dependencies(report):
        name = dep.get("name", "unknown")
        version = dep.get("version", "unknown")
        for vuln in dep.get("vulns") or []:
            if not isinstance(vuln, dict):
                continue
            ids = _vuln_ids(vuln)
            if not ids:
                continue
            if ids & allowed:
                continue
            vuln_id = vuln.get("id") or next(iter(ids))
            key = (str(name), str(version), str(vuln_id))
            if key in seen:
                continue
            seen.add(key)
            try:
                severity = severity_lookup(str(vuln_id))
            except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError):
                # Fail closed: unknown severity blocks CI until triaged.
                blocking.append(
                    f"{name}=={version}: {vuln_id} (severity lookup failed — triage required)"
                )
                continue

            if severity in {"HIGH", "CRITICAL"}:
                blocking.append(f"{name}=={version}: {vuln_id} ({severity})")
            elif severity is None:
                blocking.append(
                    f"{name}=={version}: {vuln_id} (no CVSS score — triage required)"
                )

    return blocking


def main() -> int:
    report_path = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/pip-audit.json")
    report = json.loads(report_path.read_text())
    blocking = collect_blocking(report)

    if blocking:
        print("High/critical Python vulnerabilities found:")
        for item in blocking:
            print(f"  - {item}")
        return 1

    print("No high/critical Python vulnerabilities found.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
