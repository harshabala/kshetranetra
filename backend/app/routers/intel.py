from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/intel", tags=["Intelligence Services"])

SEED_FILE = "app/seed/intel_agencies.json"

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
