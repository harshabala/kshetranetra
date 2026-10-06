from fastapi import APIRouter, HTTPException
from pathlib import Path

from app.routers.seed_json import load_seed_or_empty

router = APIRouter(prefix="/flashpoints", tags=["flashpoints"])


def load_data():
    return load_seed_or_empty(
        Path(__file__).parent.parent / "seed" / "flashpoint_briefings.json",
        encoding="utf-8",
    )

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
