from fastapi import APIRouter, HTTPException
from pathlib import Path

from app.routers.seed_json import load_seed_or_empty

router = APIRouter(prefix="/head-to-head", tags=["head_to_head"])


def load_data():
    return load_seed_or_empty(
        Path(__file__).parent.parent / "seed" / "equipment_head_to_head.json",
        encoding="utf-8",
    )

@router.get("/")
async def get_all_matchups():
    """Returns all equipment matchups."""
    return load_data()

@router.get("/{matchup_id}")
async def get_matchup(matchup_id: int):
    """Returns specific matchup by index or ID."""
    data = load_data()
    try:
        # Assuming matchup_id is passed as array index for simplicity since data lacks intrinsic IDs
        idx = int(matchup_id)
        if 0 <= idx < len(data):
            return data[idx]
        raise IndexError
    except (ValueError, IndexError):
        raise HTTPException(status_code=404, detail="Matchup not found")
