"""pip-audit CI parser must accept object and list JSON without network."""

import importlib.util
from pathlib import Path


def _load_script():
    path = Path(__file__).resolve().parents[2] / "scripts" / "pip_audit_high_critical.py"
    spec = importlib.util.spec_from_file_location("pip_audit_high_critical", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def test_iter_dependencies_accepts_pip_audit_object_schema():
    script = _load_script()
    report = {
        "dependencies": [
            {"name": "flask", "version": "0.5", "vulns": []},
            {"name": "jinja2", "version": "3.1.6", "vulns": []},
        ],
        "fixes": [],
    }
    deps = script.iter_dependencies(report)
    assert [d["name"] for d in deps] == ["flask", "jinja2"]


def test_iter_dependencies_accepts_legacy_list_schema():
    script = _load_script()
    report = [{"name": "flask", "version": "0.5", "vulns": []}]
    deps = script.iter_dependencies(report)
    assert deps[0]["name"] == "flask"


def test_object_schema_no_longer_raises_on_string_keys():
    script = _load_script()
    report = {
        "dependencies": [
            {
                "name": "safe",
                "version": "1.0",
                "vulns": [{"id": "CVE-0000-1", "aliases": []}],
            }
        ],
        "fixes": [],
    }
    blocking = script.collect_blocking(report, severity_lookup=lambda _vid: "LOW")
    assert blocking == []


def test_high_vuln_fails_ci():
    script = _load_script()
    report = {
        "dependencies": [
            {
                "name": "evil",
                "version": "1.2.3",
                "vulns": [{"id": "CVE-2099-1", "aliases": ["GHSA-xxxx"]}],
            }
        ]
    }
    blocking = script.collect_blocking(
        report, severity_lookup=lambda _vid: "HIGH", allowed_ids=()
    )
    assert blocking == ["evil==1.2.3: CVE-2099-1 (HIGH)"]


def test_allowlisted_unpatchable_jwt_ids_do_not_block():
    script = _load_script()
    report = {
        "dependencies": [
            {
                "name": "ecdsa",
                "version": "0.19.2",
                "vulns": [
                    {
                        "id": "PYSEC-2026-1325",
                        "aliases": ["GHSA-wj6h-64fc-37mp", "CVE-2024-23342"],
                    },
                    {
                        "id": "PYSEC-2026-1325",
                        "aliases": ["GHSA-wj6h-64fc-37mp", "CVE-2024-23342"],
                    },
                ],
            },
            {
                "name": "python-jose",
                "version": "3.5.0",
                "vulns": [
                    {
                        "id": "CVE-2026-85394",
                        "aliases": ["GHSA-3qf3-8w2g-rqmx"],
                    }
                ],
            },
        ],
        "fixes": [],
    }
    blocking = script.collect_blocking(report, severity_lookup=lambda _vid: "CRITICAL")
    assert blocking == []
