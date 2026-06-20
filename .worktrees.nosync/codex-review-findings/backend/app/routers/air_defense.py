from fastapi import APIRouter
import json
import os

router = APIRouter(prefix="/air-defense", tags=["Air Defense"])

SEED_FILE = "app/seed/air_defense_systems.json"

def load_systems():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_systems():
    return load_systems()

@router.get("/by-country/{country_code}")
async def get_systems_by_country(country_code: str):
    systems = load_systems()
    return [s for s in systems if s.get("country") == country_code.upper()]
