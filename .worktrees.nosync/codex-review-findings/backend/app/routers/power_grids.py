from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/power-grids", tags=["Global Power Grids"])

@router.get("")
async def get_grids():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "global_power_grids.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
