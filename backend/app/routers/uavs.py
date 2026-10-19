from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/uavs", tags=["UAVs"])

SEED_FILE = "app/seed/uav_database.json"

def load_uavs():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_uavs():
    return load_uavs()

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

# Parameterised routes last so they cannot shadow the static paths above.
@router.get("/{uav_name}")
async def get_uav(uav_name: str):
    uavs = load_uavs()
    for u in uavs:
        if u.get("name").lower() == uav_name.lower():
            return u
    raise HTTPException(status_code=404, detail="UAV not found")
