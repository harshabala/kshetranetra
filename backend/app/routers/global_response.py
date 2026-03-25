from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/global-response", tags=["Global Response"])

@router.get("/timeline")
async def get_response_timeline():
    seed_path = os.path.join(os.path.dirname(__file__), "..", "seed", "global_response_events.json")
    try:
        with open(seed_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
