from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/wargames", tags=["Wargames"])


def load_data():
    return load_package_seed("wargame_scenarios.json", missing="swallow")

@router.get("/")
def get_all_scenarios():
    return load_data()

@router.get("/{scenario_id}")
def get_scenario(scenario_id: str):
    data = load_data()
    for item in data:
        if item.get("id") == scenario_id:
            return item
    
    # Also support fetching by index if scenario_id is numeric
    if scenario_id.isdigit():
        index = int(scenario_id)
        if 0 <= index < len(data):
            return data[index]
            
    raise HTTPException(status_code=404, detail="Scenario not found")
