from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/rare-earth", tags=["Rare Earth Supply Chains"])

@router.get("")
async def get_rare_earth():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "rare_earth_supply.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
