from __future__ import annotations

import json
import math
import os

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.base_model import MilitaryBase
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


@router.get("/{base_name}")
async def get_base(base_name: str, db: Session = Depends(get_db)):
    for b in get_bases(db):
        if b.get("name", "").lower() == base_name.lower():
            return b
    raise HTTPException(status_code=404, detail="Base not found")