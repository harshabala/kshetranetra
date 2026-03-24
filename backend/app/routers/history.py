import json
import os
from fastapi import APIRouter, HTTPException
from typing import List, Optional

router = APIRouter(
    prefix="/api/history",
    tags=["history"]
)

# Load data from seed file
SEED_FILE = os.path.join(os.path.dirname(__file__), "..", "seed", "historical_conflicts.json")

def load_history():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_conflicts():
    """Retrieve all recorded historical conflicts."""
    return load_history()

@router.get("/{conflict_id}")
async def get_conflict_by_id(conflict_id: str):
    """Retrieve a specific conflict by its ID (e.g., gulf-war-1991)."""
    data = load_history()
    result = [c for c in data if c["id"].lower() == conflict_id.lower()]
    if not result:
        raise HTTPException(status_code=404, detail=f"Conflict {conflict_id} not found")
    return result[0]

@router.get("/by-theater/{theater}")
async def get_conflicts_by_theater(theater: str):
    """Retrieve conflicts filtered by combat theater."""
    data = load_history()
    result = [c for c in data if theater.lower() in c["theater"].lower()]
    if not result:
        raise HTTPException(status_code=404, detail=f"No conflicts found in theater {theater}")
    return result

@router.get("/lessons")
async def get_all_lessons():
    """Aggregate all strategic lessons learned from historical conflicts."""
    data = load_history()
    all_lessons = []
    for c in data:
        all_lessons.extend(c["key_lessons"])
    return list(set(all_lessons))
