from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/treaties", tags=["Diplomacy & Treaties"])

SEED_FILE = "app/seed/global_treaties.json"

def load_treaties():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_treaties():
    return load_treaties()

@router.get("/by-type/{treaty_type}")
async def get_by_type(treaty_type: str):
    treaties = load_treaties()
    return [t for t in treaties if t.get("type").lower() == treaty_type.lower()]

@router.get("/integrity/critical")
async def get_critical_treaties():
    treaties = load_treaties()
    return [t for t in treaties if t.get("integrity_score", 1.0) < 0.5]
