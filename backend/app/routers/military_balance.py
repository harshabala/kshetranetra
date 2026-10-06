from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/military-balance", tags=["Military Balance"])


@router.get("")
async def get_military_balance():
    # Use supply_chains.json as it contains budget, GDP pct, etc.
    data = load_package_seed("supply_chains.json")
    try:
        balance_data = []
        for country in data:
            balance_data.append({
                "code": country["country_code"],
                "name": country["country_code"],  # Should ideally be the full name
                "budget": country["defense_budget_usd_billions"],
                "gdp_pct": country["defense_budget_pct_gdp"],
                "personnel": 1000000,  # Placeholder for now
            })
        return balance_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e
