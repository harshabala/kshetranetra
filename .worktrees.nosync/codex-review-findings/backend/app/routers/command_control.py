from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/command-control", tags=["Command & Control"])

@router.get("")
async def get_command_control():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "command_hierarchy.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
