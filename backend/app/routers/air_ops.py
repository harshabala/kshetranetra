from fastapi import APIRouter
import json
import os

router = APIRouter(prefix="/air-ops", tags=["Air Ops"])

SEED_FILE = "app/seed/air_operations_ato.json"

def load_missions():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_missions():
    return load_missions()

@router.get("/{mission_id}")
async def get_mission(mission_id: str):
    missions = load_missions()
    for m in missions:
        if m.get("id") == mission_id:
            return m
    return None
