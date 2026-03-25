from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/ew", tags=["Electronic Warfare"])

@router.get("")
async def get_ew_systems():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "electronic_warfare.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
