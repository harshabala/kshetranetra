from __future__ import annotations

import json
import math
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.base_model import MilitaryBase
from app.models.user import User
from app.schemas.bases import MilitaryBaseCreate, MilitaryBaseUpdate
from app.services.domain_serializers import base_dict

router = APIRouter(prefix="/global-bases", tags=["Global Bases"])

SEED_FILE = "app/seed/military_bases_global.json"


def load_bases_json() -> list[dict]:
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def get_bases(db: Session) -> list[dict]:
    if db.query(MilitaryBase).count() > 0:
        return [base_dict(row) for row in db.query(MilitaryBase).all()]
    return load_bases_json()


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    return r * (2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)))


@router.get("/")
async def get_all_bases(db: Session = Depends(get_db)):
    return get_bases(db)


@router.get("/by-country/{country_code}")
async def get_bases_by_country(country_code: str, db: Session = Depends(get_db)):
    code = country_code.upper()
    return [b for b in get_bases(db) if b.get("country_code", "").upper() == code]


@router.get("/nearby")
async def get_nearby_bases(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_km: float = Query(500, ge=1, le=5000),
    db: Session = Depends(get_db),
):
    bases = get_bases(db)
    return [
        {**b, "distance_km": round(haversine(lat, lng, b["lat"], b["lng"]), 1)}
        for b in bases
        if haversine(lat, lng, b["lat"], b["lng"]) <= radius_km
    ]


def _find_base_row(db: Session, base_name: str) -> MilitaryBase | None:
    for row in db.query(MilitaryBase).all():
        base = base_dict(row)
        if base.get("name", "").lower() == base_name.lower():
            return row
    return None


@router.post("/", status_code=201)
async def create_base(
    body: MilitaryBaseCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    if _find_base_row(db, body.name):
        raise HTTPException(status_code=409, detail=f"Base already exists: {body.name}")
    payload = body.model_dump()
    row = MilitaryBase(
        id=uuid.uuid4(),
        name=body.name,
        country_iso=body.country_code.upper(),
        base_type=body.type,
        branch=body.branch,
        lat=body.lat,
        lng=body.lng,
        status=body.status,
        capacity=body.capacity,
        description=body.strategic_role,
        metadata_json=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return base_dict(row)


@router.put("/{base_name}")
async def update_base(
    base_name: str,
    body: MilitaryBaseUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_base_row(db, base_name)
    if not row:
        raise HTTPException(status_code=404, detail="Base not found")
    base = base_dict(row) or {"name": base_name}
    updates = body.model_dump(exclude_unset=True)
    base.update(updates)
    row.metadata_json = base
    if body.country_code is not None:
        row.country_iso = body.country_code.upper()
    if body.type is not None:
        row.base_type = body.type
    if body.branch is not None:
        row.branch = body.branch
    if body.lat is not None:
        row.lat = body.lat
    if body.lng is not None:
        row.lng = body.lng
    if body.status is not None:
        row.status = body.status
    if body.capacity is not None:
        row.capacity = body.capacity
    if body.strategic_role is not None:
        row.description = body.strategic_role
    db.commit()
    db.refresh(row)
    return base_dict(row)


@router.delete("/{base_name}", status_code=204)
async def delete_base(
    base_name: str,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_base_row(db, base_name)
    if not row:
        raise HTTPException(status_code=404, detail="Base not found")
    db.delete(row)
    db.commit()
    return None


@router.get("/{base_name}")
async def get_base(base_name: str, db: Session = Depends(get_db)):
    for b in get_bases(db):
        if b.get("name", "").lower() == base_name.lower():
            return b
    raise HTTPException(status_code=404, detail="Base not found")