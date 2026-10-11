from fastapi import APIRouter

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/air-ops", tags=["Air Ops"])

SEED_FILE = "app/seed/air_operations_ato.json"

def load_missions():
    return load_cwd_seed(SEED_FILE)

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
