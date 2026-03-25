from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/proxy-wars", tags=["Proxy Wars"])

SEED_FILE = "app/seed/proxy_wars.json"

def load_proxy_wars():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_proxy_wars():
    return load_proxy_wars()

@router.get("/{conflict_id}")
async def get_proxy_war(conflict_id: str):
    conflicts = load_proxy_wars()
    for c in conflicts:
        if c.get("id") == conflict_id:
            return c
    raise HTTPException(status_code=404, detail="Proxy conflict not found")

@router.get("/by-backer/{country_code}")
async def get_wars_by_backer(country_code: str):
    conflicts = load_proxy_wars()
    return [c for c in conflicts if country_code.upper() in [b.upper() for b in c.get("backers", [])]]

@router.get("/active")
async def get_active_proxy_wars():
    conflicts = load_proxy_wars()
    return [c for c in conflicts if c.get("status", "").lower() in ["active", "escalating"]]
