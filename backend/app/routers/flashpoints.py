from fastapi import APIRouter, HTTPException
import json
import os
from pathlib import Path

router = APIRouter(prefix="/api/flashpoints", tags=["flashpoints"])

# Helper to load data from seed JSON
def load_data():
    curr_dir = Path(__file__).parent
    seed_path = curr_dir.parent / "seed" / "flashpoint_briefings.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/")
async def get_all_flashpoints():
    """Returns list of all active global flashpoints."""
    return load_data()

@router.get("/{flashpoint_id}")
async def get_flashpoint(flashpoint_id: str):
    """Returns a single flashpoint briefing by ID."""
    data = load_data()
    for fp in data:
        if fp.get("id") == flashpoint_id:
            return fp
    raise HTTPException(status_code=404, detail="Flashpoint not found")
