from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/cyber", tags=["Cyber Warfare"])

SEED_FILE = "app/seed/cyber_capabilities.json"
INCIDENTS_FILE = "app/seed/cyber_incidents.json"


def load_capabilities():
    return load_cwd_seed(SEED_FILE)


def load_incidents():
    return load_cwd_seed(INCIDENTS_FILE)

@router.get("/")
async def get_all_cyber_capabilities():
    return load_capabilities()

@router.get("/incidents")
async def get_all_cyber_incidents():
    return load_incidents()

@router.get("/{country_code}")
async def get_country_cyber(country_code: str):
    caps = load_capabilities()
    for c in caps:
        if c.get("country") == country_code.upper():
            return c
    raise HTTPException(status_code=404, detail="Cyber capability for country not found")

@router.get("/offensive/top")
async def get_top_offensive():
    caps = load_capabilities()
    return sorted(caps, key=lambda x: x.get("offensive_capability", 0), reverse=True)[:3]
