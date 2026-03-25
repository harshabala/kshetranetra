from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/nuclear", tags=["Nuclear Strategy"])

SEED_FILE = "app/seed/nuclear_arsenals.json"

def load_arsenals():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_arsenals():
    return load_arsenals()

@router.get("/{country_code}")
async def get_country_arsenal(country_code: str):
    arsenals = load_arsenals()
    for a in arsenals:
        if a.get("country") == country_code.upper():
            return a
    raise HTTPException(status_code=404, detail="Nuclear arsenal for country not found")

@router.get("/stats/global")
async def get_global_stats():
    arsenals = load_arsenals()
    total = sum(a.get("total_warheads", 0) for a in arsenals)
    deployed = sum(a.get("deployed", 0) for a in arsenals)
    return {
        "nuclear_powers_count": len(arsenals),
        "total_global_warheads": total,
        "total_deployed_warheads": deployed
    }
