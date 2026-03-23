from fastapi import APIRouter, HTTPException
import json
from pathlib import Path

router = APIRouter(prefix="/api/cyber", tags=["cyber"])

def load_data():
    seed_path = Path(__file__).parent.parent / "seed" / "cyber_capabilities.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/")
async def get_all_cyber_capabilities():
    """Returns all global cyber warfare capabilities."""
    return load_data()

@router.get("/{country_code}")
async def get_cyber_capability(country_code: str):
    """Returns a specific country's cyber capabilities."""
    data = load_data()
    for cap in data:
        if cap.get("country_code", "").upper() == country_code.upper():
            return cap
    raise HTTPException(status_code=404, detail="Cyber capability not found for country")
