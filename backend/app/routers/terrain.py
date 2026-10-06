from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/terrain", tags=["Terrain Profiles"])

SEED_FILE = "app/seed/terrain_profiles.json"

def load_terrain():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_terrain():
    return load_terrain()

@router.get("/{terrain_id}")
async def get_terrain(terrain_id: str):
    terrain = load_terrain()
    for t in terrain:
        if t.get("id") == terrain_id:
            return t
    raise HTTPException(status_code=404, detail="Terrain profile not found")

@router.get("/by-type/{terrain_type}")
async def get_terrain_by_type(terrain_type: str):
    terrain = load_terrain()
    return [t for t in terrain if t.get("type").lower() == terrain_type.lower()]
