from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/reserves", tags=["Strategic Reserves"])

SEED_FILE = "app/seed/strategic_reserves.json"

def load_reserves():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_reserves():
    return load_reserves()

@router.get("/{country_code}")
async def get_country_reserves(country_code: str):
    reserves = load_reserves()
    for r in reserves:
        if r.get("country") == country_code.upper():
            return r
    raise HTTPException(status_code=404, detail="Reserves for country not found")

@router.get("/vulnerability/high")
async def get_vulnerable_countries():
    reserves = load_reserves()
    return [r for r in reserves if r.get("vulnerability_score", 0) >= 7]
