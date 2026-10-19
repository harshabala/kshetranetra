from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/submarines", tags=["Submarines"])

SEED_FILE = "app/seed/submarine_fleet.json"

def load_subs():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_subs():
    return load_subs()

@router.get("/by-country/{country_code}")
async def get_subs_by_country(country_code: str):
    subs = load_subs()
    return [s for s in subs if s.get("country") == country_code.upper()]

@router.get("/by-type/{sub_type}")
async def get_subs_by_type(sub_type: str):
    subs = load_subs()
    return [s for s in subs if s.get("type").upper() == sub_type.upper()]

@router.get("/on-patrol")
async def get_subs_on_patrol():
    subs = load_subs()
    return [s for s in subs if s.get("status") == "on_patrol"]

# Parameterised routes last so they cannot shadow the static paths above.
@router.get("/{name}")
async def get_sub(name: str):
    subs = load_subs()
    for sub in subs:
        if sub.get("name").lower() == name.lower() or sub.get("hull_number", "").lower() == name.lower():
            return sub
    raise HTTPException(status_code=404, detail="Submarine not found")
