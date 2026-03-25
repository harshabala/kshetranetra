from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/cyber", tags=["Cyber Warfare"])

SEED_FILE = "app/seed/cyber_capabilities.json"

def load_capabilities():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_cyber():
    return load_capabilities()

@router.get("/{country_code}")
async def get_country_cyber(country_code: str):
    caps = load_capabilities()
    for c in caps:
        if c.get("country") == country_code.upper():
            return c
    raise HTTPException(status_code=404, detail="Cyber capability for country not found")

@router.get("/offensive/top")
async def get_top_offensive():
    caps = load_capabilities()
    return sorted(caps, key=lambda x: x.get("offensive_capability", 0), reverse=True)[:3]
