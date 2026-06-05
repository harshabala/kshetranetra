from __future__ import annotations

import json
import os

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.force_profile import CountryForceProfile
from app.services.domain_serializers import force_profile_dict

router = APIRouter(prefix="/forces", tags=["Military Forces"])

FILES = {
    "air": "app/seed/air_forces.json",
    "naval": "app/seed/naval_forces.json",
    "army": "app/seed/army_forces.json",
}


def load_force_json(force_type: str, country_code: str) -> dict | None:
    path = FILES.get(force_type)
    if not path or not os.path.exists(path):
        return None
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    code = country_code.upper()
    for item in data:
        if item.get("country_code", "").upper() == code:
            return item
    return None


def load_force_db(db: Session, force_type: str, country_code: str) -> dict | None:
    row = (
        db.query(CountryForceProfile)
        .filter(
            CountryForceProfile.branch == force_type,
            CountryForceProfile.country_iso == country_code.upper(),
        )
        .first()
    )
    return force_profile_dict(row) if row else None


def get_force(db: Session, force_type: str, country_code: str) -> dict | None:
    if db.query(CountryForceProfile).count() > 0:
        found = load_force_db(db, force_type, country_code)
        if found:
            return found
    return load_force_json(force_type, country_code)


@router.get("/air/{country_code}")
async def get_air_force(country_code: str, db: Session = Depends(get_db)):
    force = get_force(db, "air", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Air force data not found")
    return force


@router.get("/naval/{country_code}")
async def get_naval_force(country_code: str, db: Session = Depends(get_db)):
    force = get_force(db, "naval", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Naval force data not found")
    return force


@router.get("/army/{country_code}")
async def get_army_force(country_code: str, db: Session = Depends(get_db)):
    force = get_force(db, "army", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Army force data not found")
    return force


@router.get("/all/{country_code}")
async def get_combined_forces(country_code: str, db: Session = Depends(get_db)):
    air = get_force(db, "air", country_code)
    naval = get_force(db, "naval", country_code)
    army = get_force(db, "army", country_code)
    if not air and not naval and not army:
        raise HTTPException(status_code=404, detail="No military data found for country")
    return {
        "country_code": country_code.upper(),
        "air_force": air,
        "naval_forces": naval,
        "army_forces": army,
    }


@router.get("/summary")
async def get_global_summary(db: Session = Depends(get_db)):
    if db.query(CountryForceProfile).count() > 0:
        codes = sorted({r.country_iso for r in db.query(CountryForceProfile.country_iso).distinct()})
    else:
        codes = set()
        for path in FILES.values():
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    for item in json.load(f):
                        if "country_code" in item:
                            codes.add(item["country_code"].upper())
        codes = sorted(codes)

    return [
        {
            "country_code": code,
            "air": get_force(db, "air", code),
            "naval": get_force(db, "naval", code),
            "army": get_force(db, "army", code),
        }
        for code in codes
    ]


@router.get("/compare")
async def compare_forces(a: str, b: str, db: Session = Depends(get_db)):
    force_a = await get_combined_forces(a, db)
    force_b = await get_combined_forces(b, db)
    return {"a": force_a, "b": force_b}