from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/chokepoints", tags=["Maritime Chokepoints"])

@router.get("")
async def get_chokepoints():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "maritime_chokepoints.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
