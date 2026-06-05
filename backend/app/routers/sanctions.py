from __future__ import annotations

import json
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.sanction import Sanction
from app.models.user import User
from app.schemas.sanctions import SanctionRegimeCreate, SanctionRegimeUpdate
from app.services.domain_serializers import sanction_regime_dict

router = APIRouter(prefix="/sanctions", tags=["sanctions"])

SEED_FILE = os.path.join(os.path.dirname(__file__), "..", "seed", "sanctions_regimes.json")


def load_sanctions_json() -> list[dict]:
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def get_sanction_regimes(db: Session) -> list[dict]:
    if db.query(Sanction).count() > 0:
        rows = db.query(Sanction).all()
        regimes = [r for r in (sanction_regime_dict(row) for row in rows) if r]
        if regimes:
            return regimes
    return load_sanctions_json()


def _find_regime_row(db: Session, country_code: str) -> Sanction | None:
    code = country_code.upper()
    for row in db.query(Sanction).all():
        regime = sanction_regime_dict(row)
        if regime and regime.get("target_country", "").upper() == code:
            return row
    return None


@router.get("/")
async def get_all_sanctions(db: Session = Depends(get_db)):
    """Retrieve all recorded sanctions regimes."""
    return get_sanction_regimes(db)


@router.get("/{country_code}")
async def get_sanctions_by_country(country_code: str, db: Session = Depends(get_db)):
    """Retrieve sanctions for a specific target country code (e.g., RUS, IRN)."""
    code = country_code.upper()
    for regime in get_sanction_regimes(db):
        if regime.get("target_country", "").upper() == code:
            return regime
    raise HTTPException(status_code=404, detail=f"No sanctions found for country {country_code}")


@router.get("/by-imposer/{body}")
async def get_sanctions_by_imposer(body: str, db: Session = Depends(get_db)):
    """Filter sanctions by the imposing body (UN, US, EU, UK)."""
    body_upper = body.upper()
    filtered = []
    for regime in get_sanction_regimes(db):
        matching = [
            b for b in regime.get("imposing_bodies", []) if b.get("name", "").upper() == body_upper
        ]
        if matching:
            filtered.append(
                {
                    "target_country": regime["target_country"],
                    "imposing_bodies": matching,
                    "impact_assessment": regime.get("impact_assessment", {}),
                }
            )
    if not filtered:
        raise HTTPException(status_code=404, detail=f"No sanctions found imposed by {body}")
    return filtered


@router.post("/", status_code=201)
async def create_sanction_regime(
    body: SanctionRegimeCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    target = body.target_country.upper()
    if _find_regime_row(db, target):
        raise HTTPException(status_code=409, detail=f"Regime already exists for {target}")
    payload = body.model_dump()
    row = Sanction(
        id=uuid.uuid4(),
        name=f"Sanctions regime — {target}",
        sanction_type="regime",
        imposing_entity="multi",
        target_countries=[target],
        status="active",
        impact_assessment=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return sanction_regime_dict(row)


@router.put("/{country_code}")
async def update_sanction_regime(
    country_code: str,
    body: SanctionRegimeUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_regime_row(db, country_code)
    if not row:
        raise HTTPException(status_code=404, detail="Regime not found")
    regime = sanction_regime_dict(row) or {"target_country": country_code.upper()}
    updates = body.model_dump(exclude_unset=True)
    regime.update(updates)
    row.impact_assessment = regime
    if body.status:
        row.status = body.status
    db.commit()
    db.refresh(row)
    return sanction_regime_dict(row)


@router.delete("/{country_code}", status_code=204)
async def delete_sanction_regime(
    country_code: str,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_regime_row(db, country_code)
    if not row:
        raise HTTPException(status_code=404, detail="Regime not found")
    db.delete(row)
    db.commit()
    return None