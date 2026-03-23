import json
import os
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/intel", tags=["Intelligence"])

DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'seed', 'intelligence_agencies.json')

def load_data():
    try:
        with open(DATA_PATH) as f:
            return json.load(f)
    except Exception:
        return []

@router.get("/")
def get_all_agencies():
    return load_data()

@router.get("/{country_code}")
def get_agencies_by_country(country_code: str):
    data = load_data()
    for item in data:
        if item.get("country", "").upper() == country_code.upper() or item.get("country_code", "").upper() == country_code.upper():
            return item
            
    raise HTTPException(status_code=404, detail="Intel agency data for country not found")
