import json
import os
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/alliances-data", tags=["Alliances"])

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'seed', 'alliances_deep.json')

def load_data():
    try:
        with open(DATA_PATH) as f:
            return json.load(f)
    except Exception:
        return []

@router.get("/")
def get_all_alliances():
    return load_data()

@router.get("/{alliance_id}")
def get_alliance(alliance_id: str):
    data = load_data()
    for item in data:
        if item.get("id") == alliance_id:
            return item
            
    # Support numeric ID lookup
    if alliance_id.isdigit():
        index = int(alliance_id)
        if 0 <= index < len(data):
            return data[index]
            
    raise HTTPException(status_code=404, detail="Alliance not found")
