from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/alliances-detailed", tags=["Military Alliances Detailed"])

SEED_FILE = "app/seed/military_alliances_detailed.json"

def load_alliances():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_alliances():
    return load_alliances()

@router.get("/{alliance_id}")
async def get_alliance(alliance_id: str):
    alliances = load_alliances()
    for a in alliances:
        if a.get("id") == alliance_id:
            return a
    raise HTTPException(status_code=404, detail="Alliance not found")

@router.get("/by-member/{country_code}")
async def get_alliances_by_member(country_code: str):
    alliances = load_alliances()
    return [a for a in alliances if country_code.upper() in [m.upper() for m in a.get("member_countries", [])]]
