from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/shipping", tags=["Global Shipping Lanes"])

SEED_FILE = "app/seed/global_shipping_lanes.json"

def load_lanes():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_lanes():
    return load_lanes()

@router.get("/{lane_id}")
async def get_lane(lane_id: str):
    lanes = load_lanes()
    for l in lanes:
        if l.get("id") == lane_id:
            return l
    raise HTTPException(status_code=404, detail="Shipping lane not found")

@router.get("/by-security/{level}")
async def get_lanes_by_security(level: str):
    lanes = load_lanes()
    return [l for l in lanes if l.get("security_level") == level.lower()]

@router.get("/choke-points")
async def get_choke_points():
    lanes = load_lanes()
    return [l for l in lanes if l.get("choke_point") is True]
