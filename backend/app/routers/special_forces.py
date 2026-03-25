from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/special-forces", tags=["Special Forces"])

SEED_FILE = "app/seed/special_forces.json"

def load_sof():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_sof():
    return load_sof()

@router.get("/{unit_name}")
async def get_unit(unit_name: str):
    sof = load_sof()
    for unit in sof:
        if unit.get("unit_name").lower() == unit_name.lower():
            return unit
    raise HTTPException(status_code=404, detail="Special Forces unit not found")

@router.get("/by-country/{country_code}")
async def get_sof_by_country(country_code: str):
    sof = load_sof()
    return [u for u in sof if u.get("country_code") == country_code.upper()]

@router.get("/by-specialization/{spec}")
async def get_sof_by_spec(spec: str):
    sof = load_sof()
    return [u for u in sof if spec.lower() in [s.lower() for s in u.get("specializations", [])]]
