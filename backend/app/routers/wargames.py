import json
import os
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/wargames", tags=["Wargames"])

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'seed', 'wargame_scenarios.json')

def load_data():
    try:
        with open(DATA_PATH) as f:
            return json.load(f)
    except Exception:
        return []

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
