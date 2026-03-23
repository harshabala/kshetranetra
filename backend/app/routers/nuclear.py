from fastapi import APIRouter, HTTPException
import json
from pathlib import Path

router = APIRouter(prefix="/api/nuclear", tags=["nuclear"])

def load_data():
    seed_path = Path(__file__).parent.parent / "seed" / "nuclear_forces.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/")
async def get_all_nuclear_forces():
    """Returns all nuclear forces data globally."""
    return load_data()

@router.get("/{country_code}")
async def get_nuclear_force(country_code: str):
    """Returns a single country's nuclear capability data."""
    data = load_data()
    for force in data:
        if force.get("country_code", "").upper() == country_code.upper():
            return force
    raise HTTPException(status_code=404, detail="Nuclear data not found for country")
