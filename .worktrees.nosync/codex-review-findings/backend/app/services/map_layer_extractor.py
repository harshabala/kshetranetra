"""Extract map layer entities (ForcePosition, SupplyLine, AirDefenseZone) from simulation events.

This is a best-effort heuristic extractor. It parses event data produced by the
simulation runner and creates corresponding map-layer rows so the frontend can
render tactical overlays without a separate enrichment step.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Keyword sets used for heuristic classification
# ---------------------------------------------------------------------------

FORCE_KEYWORDS = {"military", "deploy", "move", "attack", "strike", "naval", "combat", "movement", "troops", "fleet", "battalion", "brigade"}
SUPPLY_KEYWORDS = {"supply", "logistics", "route", "blockade", "convoy", "resupply", "shipping", "cargo"}
AIR_DEFENSE_KEYWORDS = {"air_defense", "missile", "sam", "radar", "shield", "thaad", "s-400", "s-300", "patriot", "anti-air", "air defense"}

# ---------------------------------------------------------------------------
# Fallback coordinates for common countries (capital cities)
# ---------------------------------------------------------------------------

COUNTRY_COORDS: dict[str, tuple[float, float]] = {
    "US": (38.9, -77.0),
    "USA": (38.9, -77.0),
    "RU": (55.75, 37.62),
    "RUS": (55.75, 37.62),
    "CN": (39.9, 116.4),
    "CHN": (39.9, 116.4),
    "IN": (28.6, 77.2),
    "IND": (28.6, 77.2),
    "PK": (33.7, 73.0),
    "PAK": (33.7, 73.0),
    "IR": (35.7, 51.4),
    "IRN": (35.7, 51.4),
    "UA": (50.45, 30.52),
    "UKR": (50.45, 30.52),
    "GB": (51.5, -0.12),
    "GBR": (51.5, -0.12),
    "FR": (48.86, 2.35),
    "FRA": (48.86, 2.35),
    "DE": (52.52, 13.41),
    "DEU": (52.52, 13.41),
    "JP": (35.68, 139.69),
    "JPN": (35.68, 139.69),
    "KR": (37.57, 126.98),
    "KOR": (37.57, 126.98),
    "KP": (39.02, 125.75),
    "PRK": (39.02, 125.75),
    "TW": (25.03, 121.57),
    "TWN": (25.03, 121.57),
    "IL": (31.77, 35.23),
    "ISR": (31.77, 35.23),
    "SA": (24.71, 46.67),
    "SAU": (24.71, 46.67),
    "TR": (39.93, 32.86),
    "TUR": (39.93, 32.86),
    "EG": (30.04, 31.24),
    "EGY": (30.04, 31.24),
    "AU": (-35.28, 149.13),
    "AUS": (-35.28, 149.13),
    "BR": (-15.79, -47.88),
    "BRA": (-15.79, -47.88),
    "PL": (52.23, 21.01),
    "POL": (52.23, 21.01),
}


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def extract_map_layers(
    db: Session,
    run_id: uuid.UUID,
    step_number: int,
    event_data: dict[str, Any],
) -> None:
    """Parse a single simulation event dict and persist any map-layer rows.

    This function is intentionally resilient -- it catches all exceptions
    internally so that extraction failures never crash the simulation.
    """
    try:
        _do_extract(db, run_id, step_number, event_data)
    except Exception:
        logger.exception("map_layer_extractor: failed for run=%s step=%s", run_id, step_number)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _matches(event_type: str, description: str, keywords: set[str]) -> bool:
    """Return True if the event_type or description contains any keyword."""
    haystack = f"{event_type} {description}".lower()
    return any(kw in haystack for kw in keywords)


def _extract_coords(data: dict[str, Any]) -> tuple[float, float] | None:
    """Try to pull (lat, lng) from the event data dict."""
    # Direct location object  {"location": {"lat": ..., "lng": ...}}
    loc = data.get("location")
    if isinstance(loc, dict):
        lat = loc.get("lat") or loc.get("latitude")
        lng = loc.get("lng") or loc.get("lon") or loc.get("longitude")
        if lat is not None and lng is not None:
            try:
                return (float(lat), float(lng))
            except (ValueError, TypeError):
                pass

    # Top-level lat/lng keys
    lat = data.get("lat") or data.get("latitude")
    lng = data.get("lng") or data.get("lon") or data.get("longitude")
    if lat is not None and lng is not None:
        try:
            return (float(lat), float(lng))
        except (ValueError, TypeError):
            pass

    # Coordinates array [lng, lat] (GeoJSON order)
    coords = data.get("coordinates")
    if isinstance(coords, (list, tuple)) and len(coords) >= 2:
        try:
            return (float(coords[1]), float(coords[0]))
        except (ValueError, TypeError, IndexError):
            pass

    return None


def _extract_from_to(data: dict[str, Any]) -> tuple[tuple[float, float], tuple[float, float]] | None:
    """Try to pull from/to coordinate pairs for supply lines."""
    from_data = data.get("from")
    to_data = data.get("to")
    if isinstance(from_data, dict) and isinstance(to_data, dict):
        from_coords = _extract_coords(from_data)
        to_coords = _extract_coords(to_data)
        if from_coords and to_coords:
            return (from_coords, to_coords)
    return None


def _fallback_coords(actors: list[str]) -> tuple[float, float] | None:
    """Get fallback coordinates from the first recognised actor ISO code."""
    for code in actors:
        code_upper = code.upper()
        if code_upper in COUNTRY_COORDS:
            return COUNTRY_COORDS[code_upper]
    return None


def _resolve_country_id(db: Session, actors: list[str]) -> uuid.UUID | None:
    """Look up the Country row for the first matching ISO code."""
    for code in actors:
        country = db.query(Country).filter(Country.iso_code == code.upper()).first()
        if country:
            return country.id
    return None


def _infer_unit_type(event_type: str, description: str) -> str:
    """Infer the unit type from event text."""
    text = f"{event_type} {description}".lower()
    if any(k in text for k in ("navy", "naval", "fleet", "ship", "submarine", "carrier")):
        return "navy"
    if any(k in text for k in ("air", "aircraft", "fighter", "bomber", "drone")):
        return "air_force"
    if any(k in text for k in ("missile", "icbm", "cruise missile", "ballistic")):
        return "missile"
    return "army"


def _infer_route_type(event_type: str, description: str) -> str:
    """Infer the supply route type from event text."""
    text = f"{event_type} {description}".lower()
    if any(k in text for k in ("sea", "naval", "ship", "maritime", "port")):
        return "sea"
    if any(k in text for k in ("air", "airlift", "cargo flight")):
        return "air"
    return "land"


def _do_extract(
    db: Session,
    run_id: uuid.UUID,
    step_number: int,
    event_data: dict[str, Any],
) -> None:
    """Core extraction logic -- may raise."""
    event_type: str = event_data.get("event_type", "")
    description: str = event_data.get("description", "")
    actors: list[str] = event_data.get("actors", [])
    outcome = event_data.get("outcome") or {}

    coords = _extract_coords(event_data)
    country_id = _resolve_country_id(db, actors)

    # If we can't resolve a country, skip -- the FK is non-nullable.
    if country_id is None:
        return

    # --- ForcePosition ---
    if _matches(event_type, description, FORCE_KEYWORDS):
        pos = coords or _fallback_coords(actors)
        if pos:
            strength = outcome.get("strength") or event_data.get("strength") or 0.8
            try:
                strength = float(strength)
            except (ValueError, TypeError):
                strength = 0.8
            strength = max(0.0, min(1.0, strength))

            status = event_data.get("status") or outcome.get("status") or "deployed"

            db.add(ForcePosition(
                run_id=run_id,
                step_number=step_number,
                country_id=country_id,
                unit_type=_infer_unit_type(event_type, description),
                label=description[:200] if description else event_type,
                latitude=pos[0],
                longitude=pos[1],
                strength=strength,
                status=str(status)[:50],
                data=event_data,
            ))

    # --- SupplyLine ---
    if _matches(event_type, description, SUPPLY_KEYWORDS):
        from_to = _extract_from_to(event_data)
        if from_to:
            (from_lat, from_lng), (to_lat, to_lng) = from_to
        elif coords:
            # Use coords as "from" and offset slightly as "to"
            from_lat, from_lng = coords
            to_lat, to_lng = coords[0] + 1.0, coords[1] + 1.0
        else:
            fallback = _fallback_coords(actors)
            if fallback:
                from_lat, from_lng = fallback
                to_lat, to_lng = fallback[0] + 1.0, fallback[1] + 1.0
            else:
                return

        status = event_data.get("status") or outcome.get("status") or "active"

        db.add(SupplyLine(
            run_id=run_id,
            step_number=step_number,
            country_id=country_id,
            from_lat=from_lat,
            from_lng=from_lng,
            to_lat=to_lat,
            to_lng=to_lng,
            label=description[:200] if description else event_type,
            route_type=_infer_route_type(event_type, description),
            status=str(status)[:50],
            data=event_data,
        ))

    # --- AirDefenseZone ---
    if _matches(event_type, description, AIR_DEFENSE_KEYWORDS):
        pos = coords or _fallback_coords(actors)
        if pos:
            radius = event_data.get("radius_km") or outcome.get("radius_km") or 150.0
            try:
                radius = float(radius)
            except (ValueError, TypeError):
                radius = 150.0

            system_name = event_data.get("system_name") or _infer_system_name(description) or "Unknown SAM"
            status = event_data.get("status") or outcome.get("status") or "active"

            db.add(AirDefenseZone(
                run_id=run_id,
                step_number=step_number,
                country_id=country_id,
                center_lat=pos[0],
                center_lng=pos[1],
                radius_km=radius,
                system_name=str(system_name)[:200],
                status=str(status)[:50],
                data=event_data,
            ))

    db.flush()


def _infer_system_name(description: str) -> str | None:
    """Try to find a known air defense system name in the description."""
    systems = ["S-400", "S-300", "S-500", "THAAD", "Patriot", "Iron Dome", "David's Sling", "Arrow", "Buk", "Tor", "Pantsir", "NASAMS"]
    text_lower = description.lower()
    for sys_name in systems:
        if sys_name.lower() in text_lower:
            return sys_name
    return None
