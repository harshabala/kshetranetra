"""Compact, token-budgeted seed-data context for wargame adjudication."""

from __future__ import annotations

import json
import re
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.nuclear_arsenal import NuclearArsenal
from app.routers.forces import get_force
from app.services.map_layer_extractor import COUNTRY_COORDS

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
    scenario_pack: dict | None = None,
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
    if scenario_pack:
        from app.services.knowledge_retriever import retrieve_pack_knowledge

        remaining_chars = max(1, max_chars - len("\n\n".join(sections)))
        retrieved = retrieve_pack_knowledge(
            db, scenario_pack, unique_codes,
            token_budget=max(1, remaining_chars // 5),
        )
        if retrieved.text:
            sections.append(f"CURATED SCENARIO KNOWLEDGE:\n{retrieved.text}")
    result = "\n\n".join(sections)
    if len(result) <= max_chars:
        return result
    return result[: max_chars - 20].rstrip() + "\n...[truncated]"


# ---------------------------------------------------------------------------
# Geography enrichment (Phase 2.5)
# ---------------------------------------------------------------------------

THEATER_COORDS: dict[str, tuple[float, float]] = {
    "punjab_border": (32.49, 74.53),
    "punjab": (32.49, 74.53),
    "loc": (34.0, 74.8),
    "kashmir": (34.1, 74.8),
    "ladakh": (34.5, 78.5),
    "south_china_sea": (12.0, 114.0),
    "taiwan_strait": (24.5, 119.5),
    "donbas": (48.0, 37.8),
    "crimea": (45.3, 34.1),
    "hormuz": (26.5, 56.5),
    "gaza": (31.5, 34.5),
    "golan": (33.0, 35.8),
}

CONFLICT_TYPE_DOMAINS: dict[str, list[str]] = {
    "border_skirmish": ["land", "air", "diplomacy"],
    "border_crisis": ["land", "air", "diplomacy"],
    "conventional_war": ["land", "air", "naval"],
    "naval_standoff": ["naval", "air", "diplomacy"],
    "economic_war": ["economic", "diplomacy"],
    "hybrid": ["land", "cyber", "diplomacy"],
}

DOMAIN_PRIORITY = [
    "land",
    "air",
    "naval",
    "cyber",
    "diplomacy",
    "nuclear",
    "space",
    "economic",
]

ESCALATION_THRESHOLDS: dict[int, str] = {
    1: "Routine tension — diplomatic friction, exercises, rhetoric",
    2: "Routine tension — diplomatic friction, exercises, rhetoric",
    3: "Crisis — mobilization, skirmishes, cyber probes, airspace violations",
    4: "Crisis — mobilization, skirmishes, cyber probes, airspace violations",
    5: "Limited war — sustained conventional combat in one theater",
    6: "Limited war — sustained conventional combat in one theater",
    7: "Regional war — multi-domain ops, strategic strikes, alliance entry",
    8: "Regional war — nuclear choices unlock; strategic brink visible",
    9: "Strategic brink — nuclear alert, counterforce prep, civilization-scale risk",
    10: "Nuclear exchange — WMD use or full strategic exchange",
}


def _normalize_key(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", (value or "").lower()).strip("_")


def _load_flashpoints() -> list[dict]:
    return _load_json_list("flashpoint_briefings.json")


def _scenario_iso_codes(scenario_config: dict) -> set[str]:
    return {
        str(country.get("iso_code", "")).upper()
        for country in scenario_config.get("countries", [])
        if country.get("iso_code")
    }


def _match_flashpoints(scenario_config: dict) -> list[dict]:
    iso_codes = _scenario_iso_codes(scenario_config)
    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    theater_keys = {_normalize_key(t) for t in theaters}
    region_key = _normalize_key(
        scenario_config.get("geographic_scope", {}).get("region", "")
    )

    matches: list[dict] = []
    for fp in _load_flashpoints():
        parties = {str(p).upper() for p in fp.get("parties_involved", [])}
        if iso_codes and parties.intersection(iso_codes):
            matches.append(fp)
            continue
        name_key = _normalize_key(fp.get("name", ""))
        if theater_keys and any(
            tk in name_key or name_key in tk for tk in theater_keys if tk
        ):
            matches.append(fp)
            continue
        if region_key and region_key in _normalize_key(fp.get("region", "")):
            matches.append(fp)
    return matches[:6]


def resolve_theater_center(
    scenario_config: dict,
    world_state: dict | None = None,
) -> tuple[float, float]:
    """Default map center from scenario theaters, flashpoints, or belligerent capitals."""
    geography = (world_state or {}).get("geography") or {}
    if isinstance(geography, dict):
        center = geography.get("center")
        if isinstance(center, (list, tuple)) and len(center) >= 2:
            try:
                return float(center[0]), float(center[1])
            except (TypeError, ValueError):
                pass

    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    for theater in theaters:
        key = _normalize_key(theater)
        if key in THEATER_COORDS:
            return THEATER_COORDS[key]
        for alias, coords in THEATER_COORDS.items():
            if alias in key or key in alias:
                return coords

    for fp in _match_flashpoints(scenario_config):
        lat, lng = fp.get("lat"), fp.get("lng")
        if lat is not None and lng is not None:
            return float(lat), float(lng)

    for iso in _scenario_iso_codes(scenario_config):
        coords = COUNTRY_COORDS.get(iso)
        if coords:
            return coords

    return 28.6, 77.2


def resolve_highlight_coords(
    region: str,
    scenario_config: dict,
    world_state: dict | None = None,
    *,
    fallback: tuple[float, float] | None = None,
) -> tuple[float, float]:
    """Resolve [lat, lng] for a highlight region name."""
    region_key = _normalize_key(region)
    if region_key in THEATER_COORDS:
        return THEATER_COORDS[region_key]
    for alias, coords in THEATER_COORDS.items():
        if alias in region_key or region_key in alias:
            return coords

    for fp in _match_flashpoints(scenario_config):
        name_key = _normalize_key(fp.get("name", ""))
        if region_key in name_key or name_key in region_key:
            return float(fp["lat"]), float(fp["lng"])

    for iso in _scenario_iso_codes(scenario_config):
        if iso.lower() in region_key or region_key in iso.lower():
            coords = COUNTRY_COORDS.get(iso)
            if coords:
                return coords

    return fallback or resolve_theater_center(scenario_config, world_state)


def coords_are_valid(coords: tuple[float, float] | list[float]) -> bool:
    try:
        lat, lng = float(coords[0]), float(coords[1])
    except (TypeError, ValueError, IndexError):
        return False
    if lat == 0.0 and lng == 0.0:
        return False
    return -90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0


def infer_scenario_domains(
    scenario_config: dict,
    *,
    active_domains: list[str] | None = None,
    choice_domains: list[str] | None = None,
    escalation_level: int | None = None,
) -> list[str]:
    """Derive 1–4 active domains from scenario type, theaters, and current turn."""
    conflict = _normalize_key(scenario_config.get("conflict_type", "conventional_war"))
    domains: list[str] = list(CONFLICT_TYPE_DOMAINS.get(conflict, ["land", "air", "diplomacy"]))

    theater_text = " ".join(
        scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    ).lower()
    if any(token in theater_text for token in ("naval", "sea", "strait", "maritime", "gulf")):
        domains.append("naval")
    if any(token in theater_text for token in ("cyber", "hack", "grid")):
        domains.append("cyber")
    if any(token in theater_text for token in ("space", "satellite", "orbit")):
        domains.append("space")

    scenario_type = _normalize_key(scenario_config.get("scenario_type", ""))
    if "nuclear" in conflict or "nuclear" in scenario_type:
        domains.append("nuclear")
    if escalation_level is not None and escalation_level >= 8:
        domains.append("nuclear")

    for source in (active_domains or [], choice_domains or []):
        for domain in source:
            normalized = _normalize_key(str(domain))
            if normalized in DOMAIN_PRIORITY and normalized not in domains:
                domains.append(normalized)

    ordered: list[str] = []
    seen: set[str] = set()
    for domain in DOMAIN_PRIORITY:
        if domain in domains and domain not in seen:
            seen.add(domain)
            ordered.append(domain)
        if len(ordered) >= 4:
            return ordered
    for domain in domains:
        if domain not in seen and len(ordered) < 4:
            seen.add(domain)
            ordered.append(domain)
    return ordered or ["land", "diplomacy"]


def build_geography_context(scenario_config: dict, world_state: dict | None = None) -> str:
    """Compact geography reference for the game master (real coords + theaters)."""
    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    region = scenario_config.get("geographic_scope", {}).get("region", "unknown")
    center = resolve_theater_center(scenario_config, world_state)
    lines = [
        "## Geography reference (use these real coordinates in map.highlights)",
        f"Region: {region}",
        f"Primary theaters: {', '.join(theaters) if theaters else 'unspecified'}",
        f"Theater center: [{center[0]:.4f}, {center[1]:.4f}]",
    ]

    for fp in _match_flashpoints(scenario_config):
        lines.append(
            f"- {fp.get('name')}: [{fp.get('lat')}, {fp.get('lng')}] "
            f"(severity={fp.get('severity', '?')})"
        )

    for theater in theaters[:4]:
        key = _normalize_key(theater)
        coords = THEATER_COORDS.get(key)
        if not coords:
            for alias, value in THEATER_COORDS.items():
                if alias in key or key in alias:
                    coords = value
                    break
        if coords:
            lines.append(f"- {theater}: [{coords[0]}, {coords[1]}]")

    inferred = infer_scenario_domains(scenario_config)
    lines.append(f"Scenario-relevant domains this session: {', '.join(inferred)}")
    return "\n".join(lines)


def format_escalation_reference() -> str:
    """Documented 1–10 ladder thresholds for prompt context (Phase 2.6)."""
    lines = ["## Escalation ladder thresholds (1–10)"]
    for level, description in ESCALATION_THRESHOLDS.items():
        lines.append(f"- **{level}**: {description}")
    lines.append(
        "- Nuclear choices (`domain: nuclear`) unlock at level **8+** unless scenario starts nuclear."
    )
    lines.append("- Crossing **9→10** requires grave WMD/decapitation triggers.")
    return "\n".join(lines)
