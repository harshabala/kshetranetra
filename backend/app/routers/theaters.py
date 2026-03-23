import json
import os
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/theaters", tags=["Theaters"])

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'seed', 'theaters_of_operations.json')

def load_data():
    try:
        with open(DATA_PATH) as f:
            return json.load(f)
    except Exception:
        return []

@router.get("/")
def get_all_theaters():
    return load_data()

@router.get("/{theater_id}")
def get_theater(theater_id: str):
    data = load_data()
    for item in data:
        if item.get("id") == theater_id:
            return item
            
    # Also support index-based access
    if theater_id.isdigit():
        index = int(theater_id)
        if 0 <= index < len(data):
            return data[index]
            
    raise HTTPException(status_code=404, detail="Theater not found")
