from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/dew", tags=["Directed Energy Weapons"])

@router.get("")
async def get_dew_systems():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "directed_energy.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
