from __future__ import annotations

import json
import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.nuclear_arsenal import NuclearArsenal

router = APIRouter(prefix="/nuclear", tags=["Nuclear Strategy"])

SEED_FILE = "app/seed/nuclear_arsenals.json"


def load_arsenals_json() -> list[dict]:
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _arsenals_from_db(db: Session) -> list[dict]:
    rows = db.query(NuclearArsenal).all()
    if not rows:
        return []

    by_country: dict[str, dict] = {}
    for row in rows:
        iso = (row.country_iso or "UNK").upper()
        payload = row.specs if isinstance(row.specs, dict) else {}
        if payload.get("total_warheads") is not None:
            entry = {**payload, "country": payload.get("country", iso)}
            by_country[iso] = entry
            continue

        if iso not in by_country:
            by_country[iso] = {
                "country": iso,
                "total_warheads": 0,
                "deployed": 0,
                "triad": {"land": {}, "sea": {}, "air": {}},
                "doctrine": row.description or "",
                "delivery_systems_modernization": 0.0,
            }
        entry = by_country[iso]
        qty = row.quantity or 0
        entry["total_warheads"] = int(entry.get("total_warheads", 0)) + qty
        if row.status == "deployed":
            entry["deployed"] = int(entry.get("deployed", 0)) + qty

    return list(by_country.values())


def get_arsenals(db: Session) -> list[dict]:
    if db.query(NuclearArsenal).count() > 0:
        aggregated = _arsenals_from_db(db)
        if aggregated:
            return aggregated
    return load_arsenals_json()


@router.get("/")
async def get_all_arsenals(db: Session = Depends(get_db)):
    return get_arsenals(db)


@router.get("/stats/global")
async def get_global_stats(db: Session = Depends(get_db)):
    arsenals = get_arsenals(db)
    total = sum(a.get("total_warheads", 0) for a in arsenals)
    deployed = sum(a.get("deployed", 0) for a in arsenals)
    return {
        "nuclear_powers_count": len(arsenals),
        "total_global_warheads": total,
        "total_deployed_warheads": deployed,
    }


@router.get("/{country_code}")
async def get_country_arsenal(country_code: str, db: Session = Depends(get_db)):
    code = country_code.upper()
    for a in get_arsenals(db):
        if a.get("country") == code:
            return a
    raise HTTPException(status_code=404, detail="Nuclear arsenal for country not found")