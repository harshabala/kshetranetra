from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/submarines", tags=["Submarines"])

SEED_FILE = "app/seed/submarine_fleet.json"

def load_subs():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_subs():
    return load_subs()

@router.get("/{name}")
async def get_sub(name: str):
    subs = load_subs()
    for sub in subs:
        if sub.get("name").lower() == name.lower() or sub.get("hull_number", "").lower() == name.lower():
            return sub
    raise HTTPException(status_code=404, detail="Submarine not found")

@router.get("/by-country/{country_code}")
async def get_subs_by_country(country_code: str):
    subs = load_subs()
    return [s for s in subs if s.get("country_code") == country_code.upper()]

@router.get("/by-type/{sub_type}")
async def get_subs_by_type(sub_type: str):
    subs = load_subs()
    return [s for s in subs if s.get("type").upper() == sub_type.upper()]

@router.get("/on-patrol")
async def get_subs_on_patrol():
    subs = load_subs()
    return [s for s in subs if s.get("on_patrol") is True]
