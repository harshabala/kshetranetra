from __future__ import annotations

import json
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.treaty import Treaty
from app.models.user import User
from app.schemas.treaties import TreatyCreate, TreatyUpdate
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


def _signatory_countries(value: list[str] | int | None) -> list[str]:
    if isinstance(value, list):
        return value
    return []


def _find_treaty_row(db: Session, treaty_name: str) -> Treaty | None:
    for row in db.query(Treaty).all():
        treaty = treaty_dict(row)
        if treaty.get("name", "").lower() == treaty_name.lower():
            return row
    return None


@router.post("/", status_code=201)
async def create_treaty(
    body: TreatyCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    if _find_treaty_row(db, body.name):
        raise HTTPException(status_code=409, detail=f"Treaty already exists: {body.name}")
    payload = body.model_dump()
    row = Treaty(
        id=uuid.uuid4(),
        name=body.name,
        treaty_type=body.type,
        signatory_countries=_signatory_countries(body.signatories),
        status=body.status,
        description=body.description,
        key_provisions=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return treaty_dict(row)


@router.put("/{treaty_name}")
async def update_treaty(
    treaty_name: str,
    body: TreatyUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_treaty_row(db, treaty_name)
    if not row:
        raise HTTPException(status_code=404, detail="Treaty not found")
    treaty = treaty_dict(row) or {"name": treaty_name}
    updates = body.model_dump(exclude_unset=True)
    treaty.update(updates)
    row.key_provisions = treaty
    if body.type is not None:
        row.treaty_type = body.type
    if body.signatories is not None:
        row.signatory_countries = _signatory_countries(body.signatories)
    if body.status is not None:
        row.status = body.status
    if body.description is not None:
        row.description = body.description
    db.commit()
    db.refresh(row)
    return treaty_dict(row)


@router.delete("/{treaty_name}", status_code=204)
async def delete_treaty(
    treaty_name: str,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_treaty_row(db, treaty_name)
    if not row:
        raise HTTPException(status_code=404, detail="Treaty not found")
    db.delete(row)
    db.commit()
    return None