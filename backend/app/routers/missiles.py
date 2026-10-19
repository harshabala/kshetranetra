from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/missiles", tags=["Missiles"])

SEED_FILE = "app/seed/missiles_database.json"

def load_missiles():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_missiles():
    return load_missiles()

@router.get("/by-country/{country_code}")
async def get_missiles_by_country(country_code: str):
    missiles = load_missiles()
    return [m for m in missiles if m.get("country_code") == country_code.upper()]

@router.get("/by-type/{missile_type}")
async def get_missiles_by_type(missile_type: str):
    missiles = load_missiles()
    return [m for m in missiles if m.get("type").lower() == missile_type.lower()]

@router.get("/nuclear-capable")
async def get_nuclear_capable_missiles():
    missiles = load_missiles()
    return [m for m in missiles if m.get("nuclear_capable") is True]

# Parameterised routes last so they cannot shadow the static paths above.
@router.get("/{missile_name}")
async def get_missile(missile_name: str):
    missiles = load_missiles()
    for missile in missiles:
        if missile.get("name").lower() == missile_name.lower():
            return missile
    raise HTTPException(status_code=404, detail="Missile not found")
