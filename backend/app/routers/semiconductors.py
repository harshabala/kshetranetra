from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/semiconductors", tags=["Semiconductor Hubs"])

@router.get("")
async def get_semiconductors():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "semiconductor_hubs.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
