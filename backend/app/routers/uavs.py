from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/uavs", tags=["UAVs"])

SEED_FILE = "app/seed/uav_database.json"

def load_uavs():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_uavs():
    return load_uavs()

@router.get("/{uav_name}")
async def get_uav(uav_name: str):
    uavs = load_uavs()
    for u in uavs:
        if u.get("name").lower() == uav_name.lower():
            return u
    raise HTTPException(status_code=404, detail="UAV not found")

@router.get("/by-country/{country_code}")
async def get_uavs_by_country(country_code: str):
    uavs = load_uavs()
    return [u for u in uavs if u.get("country_code") == country_code.upper()]

@router.get("/by-type/{uav_type}")
async def get_uavs_by_type(uav_type: str):
    uavs = load_uavs()
    return [u for u in uavs if u.get("type").lower() == uav_type.lower()]

@router.get("/combat-proven")
async def get_combat_proven_uavs():
    uavs = load_uavs()
    return [u for u in uavs if u.get("combat_proven") is True]
