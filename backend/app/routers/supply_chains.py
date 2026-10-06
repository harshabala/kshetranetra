from fastapi import APIRouter, HTTPException
from pathlib import Path

from app.routers.seed_json import load_seed_or_empty

router = APIRouter(prefix="/supply-chains", tags=["supply_chains"])


def load_data():
    return load_seed_or_empty(
        Path(__file__).parent.parent / "seed" / "supply_chains.json",
        encoding="utf-8",
    )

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
