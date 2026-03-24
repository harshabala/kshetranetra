import json
import os
from fastapi import APIRouter, HTTPException
from typing import List, Optional

router = APIRouter(
    prefix="/api/sanctions",
    tags=["sanctions"]
)

# Load data from seed file
SEED_FILE = os.path.join(os.path.dirname(__file__), "..", "seed", "sanctions_regimes.json")

def load_sanctions():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_sanctions():
    """Retrieve all recorded sanctions regimes."""
    return load_sanctions()

@router.get("/{country_code}")
async def get_sanctions_by_country(country_code: str):
    """Retrieve sanctions for a specific target country code (e.g., RUS, IRN)."""
    data = load_sanctions()
    result = [s for s in data if s["target_country"].upper() == country_code.upper()]
    if not result:
        raise HTTPException(status_code=404, detail=f"No sanctions found for country {country_code}")
    return result[0]

@router.get("/by-imposer/{body}")
async def get_sanctions_by_imposer(body: str):
    """Filter sanctions by the imposing body (UN, US, EU, UK)."""
    data = load_sanctions()
    body = body.upper()
    
    filtered = []
    for regime in data:
        matching_bodies = [b for b in regime["imposing_bodies"] if b["name"].upper() == body]
        if matching_bodies:
            # Return the regime with only the relevant imposing body details
            filtered.append({
                "target_country": regime["target_country"],
                "imposing_bodies": matching_bodies,
                "impact_assessment": regime["impact_assessment"]
            })
            
    if not filtered:
        raise HTTPException(status_code=404, detail=f"No sanctions found imposed by {body}")
    return filtered
