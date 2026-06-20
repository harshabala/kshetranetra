from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/hypersonic", tags=["Hypersonic Weapons"])

@router.get("")
async def get_hypersonic_assets():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "hypersonic_assets.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
