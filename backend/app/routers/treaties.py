from __future__ import annotations

import json
import os

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.treaty import Treaty
from app.services.domain_serializers import treaty_dict

router = APIRouter(prefix="/treaties", tags=["Diplomacy & Treaties"])

SEED_FILE = "app/seed/global_treaties.json"


def load_treaties_json() -> list[dict]:
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def get_treaties(db: Session) -> list[dict]:
    if db.query(Treaty).count() > 0:
        return [treaty_dict(row) for row in db.query(Treaty).all()]
    return load_treaties_json()


@router.get("/")
async def get_all_treaties(db: Session = Depends(get_db)):
    return get_treaties(db)


@router.get("/by-type/{treaty_type}")
async def get_by_type(treaty_type: str, db: Session = Depends(get_db)):
    return [t for t in get_treaties(db) if t.get("type", "").lower() == treaty_type.lower()]


@router.get("/integrity/critical")
async def get_critical_treaties(db: Session = Depends(get_db)):
    return [t for t in get_treaties(db) if t.get("integrity_score", 1.0) < 0.5]