from fastapi import APIRouter, HTTPException
import json
from pathlib import Path

router = APIRouter(prefix="/api/head-to-head", tags=["head_to_head"])

def load_data():
    seed_path = Path(__file__).parent.parent / "seed" / "equipment_head_to_head.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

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
