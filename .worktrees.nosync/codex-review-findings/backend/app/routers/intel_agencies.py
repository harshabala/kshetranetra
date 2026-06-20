from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/intel-agencies", tags=["Intelligence Agencies"])

@router.get("")
async def get_intel_agencies():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "intelligence_agencies.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
