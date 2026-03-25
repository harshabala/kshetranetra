from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/logistics", tags=["Logistics"])

@router.get("/operational")
async def get_operational_logistics():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "logistics_operational.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/supply-chains")
async def get_supply_chains():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "supply_chains.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
