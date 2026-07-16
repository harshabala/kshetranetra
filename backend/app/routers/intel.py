from fastapi import APIRouter, Depends, HTTPException, Query
import json
import os
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.user import User
from app.services.research_agent import refresh_dyad_intelligence

router = APIRouter(prefix="/intel", tags=["Intelligence Services"])

SEED_FILE = "app/seed/intel_agencies.json"

@router.post("/refresh")
def refresh_intelligence(
    dyad: str = Query(..., min_length=7, max_length=16),
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    try:
        return refresh_dyad_intelligence(db, dyad).__dict__
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

def load_agencies():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_intel():
    return load_agencies()

@router.get("/{agency_id}")
async def get_agency(agency_id: str):
    agencies = load_agencies()
    for a in agencies:
        if a.get("id").lower() == agency_id.lower():
            return a
    raise HTTPException(status_code=404, detail="Intelligence agency not found")

@router.get("/by-country/{country_code}")
async def get_agencies_by_country(country_code: str):
    agencies = load_agencies()
    return [a for a in agencies if a.get("country") == country_code.upper()]
