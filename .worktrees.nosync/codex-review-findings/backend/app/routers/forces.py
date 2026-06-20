from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/forces", tags=["Military Forces"])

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

@router.get("/summary")
async def get_global_summary():
    """Returns a summary of forces for all countries found in the seed files."""
    countries_seen = set()
    for key in FILES:
        path = FILES[key]
        if os.path.exists(path):
            with open(path, "r") as f:
                data = json.load(f)
                for item in data:
                    if "country_code" in item:
                        countries_seen.add(item["country_code"].upper())
    
    summary = []
    for code in sorted(countries_seen):
        air = load_force("air", code)
        naval = load_force("naval", code)
        army = load_force("army", code)
        summary.append({
            "country_code": code,
            "air": air,
            "naval": naval,
            "army": army
        })
    return summary

@router.get("/compare")
async def compare_forces(a: str, b: str):
    force_a = await get_combined_forces(a)
    force_b = await get_combined_forces(b)
    return {"a": force_a, "b": force_b}
