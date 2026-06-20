from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/aar", tags=["AAR"])

SEED_FILE = "app/seed/historical_war_analysis.json"

def load_aar_data():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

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
