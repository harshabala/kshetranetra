from fastapi import APIRouter, HTTPException
from typing import List, Optional

from app.routers.seed_json import load_package_seed

router = APIRouter(
    prefix="/history",
    tags=["history"]
)


def load_history():
    return load_package_seed("historical_conflicts.json", missing="empty")

@router.get("/")
async def get_all_conflicts():
    """Retrieve all recorded historical conflicts."""
    return load_history()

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


# Declared last so literal paths above are not captured as an id.
@router.get("/{conflict_id}")
async def get_conflict_by_id(conflict_id: str):
    """Retrieve a specific conflict by its ID (e.g., gulf-war-1991)."""
    data = load_history()
    result = [c for c in data if c["id"].lower() == conflict_id.lower()]
    if not result:
        raise HTTPException(status_code=404, detail=f"Conflict {conflict_id} not found")
    return result[0]
