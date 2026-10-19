from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/active-conflicts", tags=["Active Conflicts"])

SEED_FILE = "app/seed/conflicts_active_2025.json"

def load_conflicts():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_conflicts():
    return load_conflicts()

@router.get("/by-intensity/{level}")
async def get_conflicts_by_intensity(level: str):
    conflicts = load_conflicts()
    return [c for c in conflicts if c.get("intensity").lower() == level.lower()]

@router.get("/stats")
async def get_stats():
    conflicts = load_conflicts()
    total_military = sum(c.get("casualties_est", {}).get("military", 0) for c in conflicts)
    total_civilian = sum(c.get("casualties_est", {}).get("civilian", 0) for c in conflicts)
    total_displaced = sum(c.get("displaced", 0) for c in conflicts)
    
    return {
        "active_count": len(conflicts),
        "total_military_casualties": total_military,
        "total_civilian_casualties": total_civilian,
        "total_displaced": total_displaced
    }

# Parameterised routes last so they cannot shadow the static paths above.
@router.get("/{conflict_id}")
async def get_conflict(conflict_id: str):
    conflicts = load_conflicts()
    for c in conflicts:
        if c.get("id") == conflict_id:
            return c
    raise HTTPException(status_code=404, detail="Conflict not found")
