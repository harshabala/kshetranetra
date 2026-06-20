from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/nc2", tags=["Nuclear Command & Control"])

@router.get("/hierarchy")
async def get_command_hierarchy():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "command_hierarchy.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/forces")
async def get_nuclear_forces():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "nuclear_forces.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
