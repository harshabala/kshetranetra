"""Compact, token-budgeted seed-data context for wargame adjudication."""

from __future__ import annotations

import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.nuclear_arsenal import NuclearArsenal
from app.routers.forces import get_force

SEED_DIR = Path(__file__).resolve().parent.parent / "seed"
DEFAULT_MAX_CHARS = 8000


def _load_json_list(filename: str) -> list[dict]:
    path = SEED_DIR / filename
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, list) else [data]


def _find_by_country(items: list[dict], iso: str, *keys: str) -> dict | None:
    code = iso.upper()
    for item in items:
        for key in keys:
            value = item.get(key)
            if value and str(value).upper() == code:
                return item
    return None


def _summarize_force(force: dict | None, branch: str) -> str:
    if not force:
        return f"{branch}: no seed data"
    total = force.get("total_aircraft") or force.get("total_vessels") or force.get("total_personnel")
    combat = force.get("combat_aircraft") or force.get("combat_vessels") or force.get("active_divisions")
    headline = f"{branch}: "
    if total is not None:
        headline += f"total={total}"
    if combat is not None:
        headline += f", combat={combat}"
    platforms = force.get("fighters") or force.get("ships") or force.get("divisions") or []
    if platforms:
        names = [p.get("name", p.get("class", "unit")) for p in platforms[:3]]
        headline += f"; key platforms: {', '.join(names)}"
    return headline


def _summarize_nuclear(db: Session, iso: str) -> str:
    rows = (
        db.query(NuclearArsenal)
        .filter(NuclearArsenal.country_iso == iso.upper())
        .all()
    )
    if rows:
        total = sum(row.quantity or 0 for row in rows)
        deployed = sum(row.quantity or 0 for row in rows if row.status == "deployed")
        systems = sorted({row.delivery_system for row in rows if row.delivery_system})[:4]
        return (
            f"nuclear: total_warheads≈{total}, deployed≈{deployed}, "
            f"delivery={', '.join(systems) or 'unknown'}"
        )

    seed = _find_by_country(_load_json_list("nuclear_arsenals.json"), iso, "country")
    if not seed:
        seed = _find_by_country(_load_json_list("nuclear_forces.json"), iso, "country")
    if not seed:
        return "nuclear: no arsenal data"
    return (
        f"nuclear: total_warheads={seed.get('total_warheads', '?')}, "
        f"deployed={seed.get('deployed', '?')}, doctrine={seed.get('doctrine', 'unknown')}"
    )


def _summarize_cyber(iso: str) -> str:
    seed = _find_by_country(_load_json_list("cyber_capabilities.json"), iso, "country")
    if not seed:
        return "cyber: no capability data"
    return (
        f"cyber: offensive={seed.get('offensive_capability', '?')}, "
        f"defensive={seed.get('defensive_capability', '?')}, "
        f"command={seed.get('cyber_command', 'unknown')}"
    )


def build_country_context(db: Session, iso: str) -> str:
    """Build a compact context block for one belligerent."""
    iso = iso.upper()
    lines = [f"## {iso}"]
    for branch in ("air", "naval", "army"):
        force = get_force(db, branch, iso)
        lines.append(_summarize_force(force, branch))
    lines.append(_summarize_nuclear(db, iso))
    lines.append(_summarize_cyber(iso))
    return "\n".join(lines)


def build_wargame_context(
    db: Session,
    iso_codes: list[str],
    *,
    max_chars: int = DEFAULT_MAX_CHARS,
) -> str:
    """Pull belligerent forces/nuclear/cyber into a token-budgeted context string."""
    unique_codes = []
    seen: set[str] = set()
    for code in iso_codes:
        normalized = (code or "").upper()
        if normalized and normalized not in seen:
            seen.add(normalized)
            unique_codes.append(normalized)

    if not unique_codes:
        return "No belligerent ISO codes supplied."

    sections = [build_country_context(db, iso) for iso in unique_codes]
    result = "\n\n".join(sections)
    if len(result) <= max_chars:
        return result
    return result[: max_chars - 20].rstrip() + "\n...[truncated]"