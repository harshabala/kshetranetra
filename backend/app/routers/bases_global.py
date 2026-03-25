from fastapi import APIRouter, HTTPException, Query
import json
import os
import math

router = APIRouter(prefix="/api/global-bases", tags=["Global Bases"])

SEED_FILE = "app/seed/military_bases_global.json"

def load_bases():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

def haversine(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@router.get("/")
async def get_all_bases():
    return load_bases()

@router.get("/{base_name}")
async def get_base(base_name: str):
    bases = load_bases()
    for b in bases:
        if b.get("name").lower() == base_name.lower():
            return b
    raise HTTPException(status_code=404, detail="Base not found")

@router.get("/by-country/{country_code}")
async def get_bases_by_country(country_code: str):
    bases = load_bases()
    return [b for b in bases if b.get("country_code") == country_code.upper()]

@router.get("/by-type/{base_type}")
async def get_bases_by_type(base_type: str):
    bases = load_bases()
    return [b for b in bases if b.get("type").lower() == base_type.lower()]

@router.get("/nearby")
async def get_nearby_bases(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_km: float = Query(100)
):
    bases = load_bases()
    nearby = []
    for b in bases:
        dist = haversine(lat, lng, b.get("lat"), b.get("lng"))
        if dist <= radius_km:
            b_with_dist = b.copy()
            b_with_dist["distance_km"] = round(dist, 2)
            nearby.append(b_with_dist)
    return sorted(nearby, key=lambda x: x["distance_km"])
