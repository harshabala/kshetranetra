from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/shipping", tags=["Global Shipping Lanes"])

SEED_FILE = "app/seed/global_shipping_lanes.json"

def load_lanes():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_lanes():
    return load_lanes()

@router.get("/by-security/{level}")
async def get_lanes_by_security(level: str):
    lanes = load_lanes()
    return [lane for lane in lanes if lane.get("security_level") == level.lower()]

@router.get("/choke-points")
async def get_choke_points():
    lanes = load_lanes()
    return [lane for lane in lanes if lane.get("choke_point") is True]


# Declared last so literal paths above are not captured as an id.
@router.get("/{lane_id}")
async def get_lane(lane_id: str):
    lanes = load_lanes()
    for lane in lanes:
        if lane.get("id") == lane_id:
            return lane
    raise HTTPException(status_code=404, detail="Shipping lane not found")
