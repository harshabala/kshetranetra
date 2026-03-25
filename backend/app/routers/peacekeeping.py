from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/peacekeeping", tags=["UN Peacekeeping"])

SEED_FILE = "app/seed/un_peacekeeping.json"

def load_missions():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_missions():
    return load_missions()

@router.get("/{mission_name}")
async def get_mission(mission_name: str):
    missions = load_missions()
    for m in missions:
        if m.get("mission_name").lower() == mission_name.lower():
            return m
    raise HTTPException(status_code=404, detail="Mission not found")

@router.get("/by-contributor/{country_code}")
async def get_missions_by_contributor(country_code: str):
    missions = load_missions()
    return [m for m in missions if country_code.upper() in [c.upper() for c in m.get("contributing_countries", [])]]
