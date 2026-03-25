from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/spec-ops", tags=["Special Operations & Paramilitary"])

GROUPS_FILE = "app/seed/special_operations_groups.json"
PARAMILITARY_FILE = "app/seed/paramilitary_forces.json"

def load_json(path):
    if not os.path.exists(path):
        return []
    with open(path, "r") as f:
        return json.load(f)

@router.get("/groups")
async def get_all_groups():
    return load_json(GROUPS_FILE)

@router.get("/paramilitary")
async def get_all_paramilitary():
    return load_json(PARAMILITARY_FILE)

@router.get("/deployed")
async def get_deployed_units():
    groups = load_json(GROUPS_FILE)
    para = load_json(PARAMILITARY_FILE)
    
    deployed_groups = [g for g in groups if g.get("status") == "Deployed"]
    active_para = [p for p in para if p.get("operational_status") in ["High Activity", "Active"]]
    
    return {
        "groups": deployed_groups,
        "paramilitary": active_para
    }
