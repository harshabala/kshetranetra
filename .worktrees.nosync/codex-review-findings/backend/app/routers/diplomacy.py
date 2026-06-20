import json
import os
from fastapi import APIRouter, HTTPException
from typing import List, Optional

router = APIRouter(
    prefix="/diplomacy",
    tags=["diplomacy"]
)

SEED_FILE = os.path.join(os.path.dirname(__file__), "..", "seed", "strategic_relationships.json")

def load_relations():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_relations():
    """Retrieve all tracked bilateral strategic relationships."""
    return load_relations()

@router.get("/{country_a}/{country_b}")
async def get_bilateral_relation(country_a: str, country_b: str):
    """Retrieve specific bilateral relationship between two countries."""
    code_a = country_a.upper()
    code_b = country_b.upper()
    
    relations = load_relations()
    result = next((r for r in relations if (r["country_a"] == code_a and r["country_b"] == code_b) or (r["country_a"] == code_b and r["country_b"] == code_a)), None)
    
    if not result:
        raise HTTPException(status_code=404, detail=f"No diplomatic relationship data found for {country_a} and {country_b}")
    return result

@router.get("/allies/{country_code}")
async def get_allies(country_code: str):
    """Retrieve all countries currently allied with the target country."""
    code = country_code.upper()
    allies = []
    relations = load_relations()
    for r in relations:
        if r["status"] == "allied":
            if r["country_a"] == code:
                allies.append(r["country_b"])
            elif r["country_b"] == code:
                allies.append(r["country_a"])
    return allies

@router.get("/hostile/{country_code}")
async def get_hostiles(country_code: str):
    """Retrieve all countries currently at war or in a hostile relationship with the target country."""
    code = country_code.upper()
    hostiles = []
    relations = load_relations()
    for r in relations:
        if r["status"] in ["hostile", "at_war"]:
            if r["country_a"] == code:
                hostiles.append(r["country_b"])
            elif r["country_b"] == code:
                hostiles.append(r["country_a"])
    return hostiles
