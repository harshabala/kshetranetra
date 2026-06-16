from __future__ import annotations

import json
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.nuclear_arsenal import NuclearArsenal
from app.models.user import User
from app.schemas.nuclear import NuclearArsenalCreate, NuclearArsenalUpdate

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


def _find_arsenal_row(db: Session, country_code: str) -> NuclearArsenal | None:
    code = country_code.upper()
    for row in db.query(NuclearArsenal).all():
        specs = row.specs if isinstance(row.specs, dict) else {}
        country = str(specs.get("country", row.country_iso or "")).upper()
        if country == code:
            return row
    return None


def _payload_from_row(row: NuclearArsenal) -> dict:
    specs = row.specs if isinstance(row.specs, dict) else {}
    if specs.get("total_warheads") is not None:
        return {**specs, "country": specs.get("country", row.country_iso)}
    return {
        "country": row.country_iso,
        "total_warheads": row.quantity or 0,
        "deployed": row.quantity if row.status == "deployed" else 0,
        "triad": {"land": {}, "sea": {}, "air": {}},
        "doctrine": row.description or "",
        "delivery_systems_modernization": 0.0,
    }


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


@router.post("/", status_code=201)
async def create_nuclear_arsenal(
    body: NuclearArsenalCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    target = body.country.upper()
    if _find_arsenal_row(db, target):
        raise HTTPException(status_code=409, detail=f"Arsenal already exists for {target}")
    payload = body.model_dump()
    payload["country"] = target
    row = NuclearArsenal(
        id=uuid.uuid4(),
        country_iso=target,
        warhead_type="aggregate",
        delivery_system="multi",
        quantity=payload.get("total_warheads", 0),
        status="deployed",
        description=payload.get("doctrine"),
        specs=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _payload_from_row(row)


@router.put("/{country_code}")
async def update_nuclear_arsenal(
    country_code: str,
    body: NuclearArsenalUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_arsenal_row(db, country_code)
    if not row:
        raise HTTPException(status_code=404, detail="Arsenal not found")
    payload = _payload_from_row(row)
    updates = body.model_dump(exclude_unset=True)
    payload.update(updates)
    row.specs = payload
    row.country_iso = payload.get("country", country_code.upper())
    row.quantity = int(payload.get("total_warheads", row.quantity or 0))
    if body.doctrine is not None:
        row.description = body.doctrine
    db.commit()
    db.refresh(row)
    return _payload_from_row(row)


@router.delete("/{country_code}", status_code=204)
async def delete_nuclear_arsenal(
    country_code: str,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_arsenal_row(db, country_code)
    if not row:
        raise HTTPException(status_code=404, detail="Arsenal not found")
    db.delete(row)
    db.commit()
    return None