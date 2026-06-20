from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/infrastructure", tags=["Global Infrastructure"])

@router.get("")
async def get_infrastructure():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "global_infrastructure.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
