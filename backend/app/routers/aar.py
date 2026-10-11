from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/aar", tags=["AAR"])

SEED_FILE = "app/seed/historical_war_analysis.json"

def load_aar_data():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_aars():
    return load_aar_data()

@router.get("/{conflict_name}")
async def get_aar(conflict_name: str):
    data = load_aar_data()
    for item in data:
        if item.get("conflict").lower() == conflict_name.lower():
            return item
    raise HTTPException(status_code=404, detail="AAR not found")
