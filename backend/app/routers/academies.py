from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/academies", tags=["Academies"])

SEED_FILE = "app/seed/military_academies.json"

def load_academies():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_academies():
    return load_academies()

@router.get("/{academy_id}")
async def get_academy(academy_id: str):
    data = load_academies()
    for item in data:
        if item.get("id") == academy_id:
            return item
    raise HTTPException(status_code=404, detail="Academy not found")
