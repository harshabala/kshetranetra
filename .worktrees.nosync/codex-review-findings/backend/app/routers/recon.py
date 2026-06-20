from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/recon", tags=["Reconnaissance"])

@router.get("")
async def get_recon_data():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "recon_intel.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
