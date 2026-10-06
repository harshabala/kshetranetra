from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/api/logistics", tags=["Logistics & Supply Chain"])

BASES_FILE = "app/seed/supply_bases.json"
HUBS_FILE = "app/seed/logistics_hubs.json"


def load_data(file_path):
    return load_cwd_seed(file_path)

@router.get("/bases")
async def get_all_bases():
    return load_data(BASES_FILE)

@router.get("/hubs")
async def get_all_hubs():
    return load_data(HUBS_FILE)

@router.get("/hubs/{region}")
async def get_regional_hub(region: str):
    hubs = load_data(HUBS_FILE)
    for h in hubs:
        if h.get("region").lower() == region.lower():
            return h
    raise HTTPException(status_code=404, detail="Regional logistics hub not found")

@router.get("/bases/critical")
async def get_critical_bases():
    bases = load_data(BASES_FILE)
    return [b for b in bases if b.get("surge_capacity", 0) >= 0.9]
