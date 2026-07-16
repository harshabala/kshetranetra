from fastapi import APIRouter, Depends, HTTPException, Query
import json
import os
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.knowledge import IntelReport
from app.models.user import User
from app.services.research_agent import _canonical_dyad, intel_freshness, refresh_dyad_intelligence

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


@router.get("/freshness")
def intelligence_freshness(
    dyad: str = Query(..., min_length=7, max_length=16),
    db: Session = Depends(get_db),
):
    """Player-safe status only; never expose live report text or source URLs."""
    try:
        freshness = intel_freshness(db, dyad)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {
        "dyad": _canonical_dyad(dyad),
        "label": freshness.label,
        "staleness_days": freshness.staleness_days,
        "collected_on": freshness.collected_on.isoformat() if freshness.collected_on else None,
    }


@router.get("/reports")
def intelligence_reports(
    dyad: str = Query(..., min_length=7, max_length=16),
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    """Operational report inspection remains administrator-only."""
    try:
        canonical = _canonical_dyad(dyad)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    reports = db.query(IntelReport).filter_by(dyad=canonical).order_by(IntelReport.report_date.desc()).all()
    return {"reports": [
        {
            "id": str(report.id), "dyad": report.dyad, "report_date": report.report_date.isoformat(),
            "headline": report.headline, "body_md": report.body_md, "events": report.events,
            "staleness_days": report.staleness_days,
            "freshness_checked_at": report.freshness_checked_at.isoformat() if report.freshness_checked_at else None,
        }
        for report in reports
    ]}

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
