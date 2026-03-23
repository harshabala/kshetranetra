from fastapi import APIRouter, HTTPException
import json
from pathlib import Path

router = APIRouter(prefix="/api/supply-chains", tags=["supply_chains"])

def load_data():
    seed_path = Path(__file__).parent.parent / "seed" / "supply_chains.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/")
async def get_all_supply_chains():
    """Returns all supply chain and logistical data globally."""
    return load_data()

@router.get("/{country_code}")
async def get_supply_chain(country_code: str):
    """Returns specific country's supply chain data."""
    data = load_data()
    for chain in data:
        if chain.get("country_code", "").upper() == country_code.upper():
            return chain
    raise HTTPException(status_code=404, detail="Supply chain data not found for country")
