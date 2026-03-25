from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/forces", tags=["Military Forces"])

FILES = {
    "air": "app/seed/air_forces.json",
    "naval": "app/seed/naval_forces.json",
    "army": "app/seed/army_forces.json"
}

def load_force(force_type, country_code):
    path = FILES.get(force_type)
    if not path or not os.path.exists(path):
        return None
    with open(path, "r") as f:
        data = json.load(f)
        for item in data:
            if item.get("country_code") == country_code.upper():
                return item
    return None

@router.get("/air/{country_code}")
async def get_air_force(country_code: str):
    force = load_force("air", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Air force data not found")
    return force

@router.get("/naval/{country_code}")
async def get_naval_force(country_code: str):
    force = load_force("naval", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Naval force data not found")
    return force

@router.get("/army/{country_code}")
async def get_army_force(country_code: str):
    force = load_force("army", country_code)
    if not force:
        raise HTTPException(status_code=404, detail="Army force data not found")
    return force

@router.get("/all/{country_code}")
async def get_combined_forces(country_code: str):
    air = load_force("air", country_code)
    naval = load_force("naval", country_code)
    army = load_force("army", country_code)
    
    if not air and not naval and not army:
        raise HTTPException(status_code=404, detail="No military data found for country")
        
    return {
        "country_code": country_code.upper(),
        "air_force": air,
        "naval_forces": naval,
        "army_forces": army
    }

@router.get("/compare")
async def compare_forces(a: str, b: str):
    force_a = await get_combined_forces(a)
    force_b = await get_combined_forces(b)
    return {"a": force_a, "b": force_b}
