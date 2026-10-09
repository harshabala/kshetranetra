#!/usr/bin/env python3
"""Fail when pip-audit JSON report contains HIGH/CRITICAL vulnerabilities."""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from pathlib import Path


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


def main() -> int:
    report_path = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/pip-audit.json")
    report = json.loads(report_path.read_text())
    # pip-audit >= 2.x emits {"dependencies": [...], "fixes": [...]}; older
    # versions emitted a bare list.
    dependencies = report.get("dependencies", []) if isinstance(report, dict) else report
    if not isinstance(dependencies, list):
        print(f"Unrecognised pip-audit report format in {report_path}")
        return 1

    blocking: list[str] = []
    for dep in dependencies:
        if not isinstance(dep, dict):
            continue
        name = dep.get("name", "unknown")
        version = dep.get("version", "unknown")
        for vuln in dep.get("vulns", []):
            vuln_id = vuln.get("id")
            if not vuln_id:
                continue
            try:
                severity = severity_from_osv(vuln_id)
            except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError):
                # Fail closed: unknown severity blocks CI until triaged.
                severity = "UNKNOWN"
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

    if blocking:
        print("High/critical Python vulnerabilities found:")
        for item in blocking:
            print(f"  - {item}")
        return 1

    print("No high/critical Python vulnerabilities found.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())