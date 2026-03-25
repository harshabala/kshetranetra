from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/missiles", tags=["Missiles"])

SEED_FILE = "app/seed/missiles_database.json"

def load_missiles():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_missiles():
    return load_missiles()

@router.get("/{missile_name}")
async def get_missile(missile_name: str):
    missiles = load_missiles()
    for missile in missiles:
        if missile.get("name").lower() == missile_name.lower():
            return missile
    raise HTTPException(status_code=404, detail="Missile not found")

@router.get("/by-country/{country_code}")
async def get_missiles_by_country(country_code: str):
    missiles = load_missiles()
    return [m for m in missiles if m.get("country_code") == country_code.upper()]

@router.get("/by-type/{missile_type}")
async def get_missiles_by_type(missile_type: str):
    missiles = load_missiles()
    return [m for m in missiles if m.get("type").lower() == missile_type.lower()]

@router.get("/nuclear-capable")
async def get_nuclear_capable_missiles():
    missiles = load_missiles()
    return [m for m in missiles if m.get("nuclear_capable") is True]
