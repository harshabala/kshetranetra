from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/proliferation", tags=["Arms Proliferation & Illicit Trade"])

SEED_FILE = "app/seed/arms_proliferators.json"

def load_proliferators():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_proliferators():
    return load_proliferators()

@router.get("/critical")
async def get_critical_threats():
    proliferators = load_proliferators()
    return [p for p in proliferators if p.get("alert_level") == "Critical"]

@router.get("/entity/{entity_id}")
async def get_entity(entity_id: str):
    proliferators = load_proliferators()
    for p in proliferators:
        if p.get("id").lower() == entity_id.lower():
            return p
    raise HTTPException(status_code=404, detail="Proliferator entity not found")
