"""Frontend data hooks must call endpoints the backend actually serves.

``useApiData`` falls back to bundled demo data when a request fails, so a
typo or a never-built endpoint looks like a working page. This test reads
every ``useApiData('/api/...')`` call in the frontend and checks the path
against the backend route table.
"""

import re
from pathlib import Path

import pytest

from app.main import app

FRONTEND_SRC = Path(__file__).resolve().parents[2] / "frontend" / "src"
HOOK_CALL = re.compile(r"useApiData(?:<[^>]*>)?\(\s*[`'\"](/api/[^`'\"?]*)")

# Admin console pages that still render placeholder data; their endpoints
# were never built. Remove an entry when its endpoint lands.
KNOWN_UNBUILT = {
    "/api/admin",
    "/api/admin/dashboard",
    "/api/admin/logs",
    "/api/admin/users",
    "/api/settings",
}


def _route_patterns() -> list[re.Pattern[str]]:
    patterns = []
    for path in app.openapi()["paths"]:
        template = re.sub(r"\{[^}]+\}", "[^/]+", path.rstrip("/"))
        patterns.append(re.compile(f"^{template}/?$"))
    return patterns


def _frontend_calls() -> list[tuple[str, str]]:
    calls = []
    for source in FRONTEND_SRC.rglob("*.ts*"):
        if "__tests__" in source.parts:
            continue
        for match in HOOK_CALL.finditer(source.read_text(encoding="utf-8")):
            path = re.sub(r"\$\{[^}]+\}", "X", match.group(1)).rstrip("/")
            calls.append((str(source.relative_to(FRONTEND_SRC)), path))
    return calls


@pytest.mark.skipif(not FRONTEND_SRC.is_dir(), reason="frontend sources not present")
def test_frontend_use_api_data_paths_exist_in_backend():
    calls = _frontend_calls()
    assert len(calls) > 50, "expected to find the frontend useApiData calls"
    patterns = _route_patterns()
    missing = sorted(
        f"{source}: {path}"
        for source, path in calls
        if path not in KNOWN_UNBUILT and not any(p.match(path) for p in patterns)
    )
    assert missing == []
