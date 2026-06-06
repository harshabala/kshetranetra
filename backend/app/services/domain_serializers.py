"""Map domain ORM rows to API shapes expected by the frontend (seed JSON compatible)."""

from __future__ import annotations

from app.models.base_model import MilitaryBase
from app.models.equipment import Equipment
from app.models.exercise import MilitaryExercise
from app.models.force_profile import CountryForceProfile
from app.models.sanction import Sanction
from app.models.treaty import Treaty


def sanction_regime_dict(row: Sanction) -> dict | None:
    payload = row.impact_assessment if isinstance(row.impact_assessment, dict) else None
    if payload and payload.get("target_country"):
        return payload
    targets = row.target_countries or []
    if not targets:
        return None
    return {
        "target_country": targets[0],
        "imposing_bodies": [],
        "impact_assessment": payload or {},
        "evasion_methods": [],
        "enforcement_gaps": [],
    }


def base_dict(row: MilitaryBase) -> dict:
    if isinstance(row.metadata_json, dict) and row.metadata_json.get("name"):
        return row.metadata_json
    return {
        "name": row.name,
        "country_code": row.country_iso,
        "lat": row.lat,
        "lng": row.lng,
        "type": row.base_type,
        "branch": row.branch,
        "status": row.status,
        "capacity": row.capacity,
        "strategic_role": row.description,
    }


def exercise_dict(row: MilitaryExercise) -> dict:
    if isinstance(row.objectives, dict) and row.objectives.get("name"):
        return row.objectives
    return {
        "name": row.name,
        "type": row.exercise_type,
        "participants": row.participating_countries or [],
        "location": row.location,
        "start_date": row.start_date.isoformat() if row.start_date else None,
        "status": row.status,
        "objectives": row.objectives if isinstance(row.objectives, list) else [],
        "description": row.description,
    }


def treaty_dict(row: Treaty) -> dict:
    if isinstance(row.key_provisions, dict) and row.key_provisions.get("name"):
        return row.key_provisions
    return {
        "name": row.name,
        "type": row.treaty_type,
        "signatories": row.signatory_countries or [],
        "status": row.status,
        "description": row.description,
    }


def equipment_dict(row: Equipment) -> dict:
    return {
        "id": str(row.id),
        "country_iso": row.country_iso,
        "branch": row.branch,
        "category": row.category,
        "name": row.name,
        "quantity": row.quantity,
        "specs": row.specs or {},
        "status": row.status,
    }


def force_profile_dict(row: CountryForceProfile) -> dict:
    if isinstance(row.payload, dict) and row.payload.get("country_code"):
        return row.payload
    return {
        "country_code": row.country_iso,
        "branch": row.branch,
        **(row.payload or {}),
    }