from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/military-balance", tags=["Military Balance"])

@router.get("")
async def get_military_balance():
    # Use supply_chains.json as it contains budget, GDP pct, etc.
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "supply_chains.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        
        # Transform data to match the frontend expectations
        balance_data = []
        for country in data:
            balance_data.append({
                "code": country["country_code"],
                "name": country["country_code"], # Should ideally be the full name
                "budget": country["defense_budget_usd_billions"],
                "gdp_pct": country["defense_budget_pct_gdp"],
                # Some fields might need to be calculated or fetched from other sources
                "personnel": 1000000 # Placeholder for now
            })
        return balance_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
