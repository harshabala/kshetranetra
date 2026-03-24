import json
import os
from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict

router = APIRouter(
    prefix="/api/countries",
    tags=["countries"]
)

COUNTRY_INFO = {
    "USA": {"name": "United States", "region": "North America"},
    "CHN": {"name": "China", "region": "East Asia"},
    "RUS": {"name": "Russia", "region": "Eurasia"},
    "IND": {"name": "India", "region": "South Asia"},
    "PAK": {"name": "Pakistan", "region": "South Asia"},
    "ISR": {"name": "Israel", "region": "Middle East"},
    "GBR": {"name": "United Kingdom", "region": "Europe"},
    "FRA": {"name": "France", "region": "Europe"},
    "PRK": {"name": "North Korea", "region": "East Asia"},
    "IRN": {"name": "Iran", "region": "Middle East"},
    "JPN": {"name": "Japan", "region": "East Asia"},
    "KOR": {"name": "South Korea", "region": "East Asia"},
    "TUR": {"name": "Turkey", "region": "Middle East"},
    "AUS": {"name": "Australia", "region": "Oceania"},
    "DEU": {"name": "Germany", "region": "Europe"}
}

SEED_DIR = os.path.join(os.path.dirname(__file__), "..", "seed")

def load_json(filename: str):
    path = os.path.join(SEED_DIR, filename)
    if not os.path.exists(path):
        return []
    with open(path, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_countries():
    """Retrieve basic info for all supported countries."""
    return [{"code": k, **v} for k, v in COUNTRY_INFO.items()]

@router.get("/{country_code}")
async def get_country_profile(country_code: str):
    """Retrieve a unified strategic profile for a country, merging data from all intelligence feeds."""
    code = country_code.upper()
    if code not in COUNTRY_INFO:
        raise HTTPException(status_code=404, detail=f"Country {country_code} not supported")
    
    profile = {
        "code": code,
        "name": COUNTRY_INFO[code]["name"],
        "region": COUNTRY_INFO[code]["region"],
        "intelligence": {}
    }

    # Pull Supply Chain Data
    supply_data = load_json("supply_chains.json")
    country_supply = next((s for s in supply_data if s["country"] == code), None)
    if country_supply:
        profile["intelligence"]["economic"] = {
            "defense_budget_usd_bn": country_supply.get("defense_budget_usd_bn"),
            "primary_suppliers": country_supply.get("primary_suppliers"),
            "critical_dependencies": country_supply.get("critical_dependencies")
        }

    # Pull Nuclear Forces Data
    nuke_data = load_json("nuclear_forces.json")
    country_nukes = next((n for n in nuke_data if n["country"] == code), None)
    if country_nukes:
        profile["intelligence"]["nuclear"] = {
            "total_warheads": country_nukes.get("total_warheads"),
            "delivery_systems": country_nukes.get("delivery_systems"),
            "alert_status": country_nukes.get("alert_status")
        }

    # Pull Cyber Capabilities
    cyber_data = load_json("cyber_capabilities.json")
    country_cyber = next((c for c in cyber_data if c["country"] == code), None)
    if country_cyber:
        profile["intelligence"]["cyber"] = {
            "offensive_tier": country_cyber.get("offensive_tier"),
            "defensive_tier": country_cyber.get("defensive_tier"),
            "focus_areas": country_cyber.get("focus_areas")
        }

    return profile

@router.get("/{country_code}/equipment")
async def get_country_equipment(country_code: str):
    """Retrieve equipment inventory and technical specifications for a specific country."""
    code = country_code.upper()
    equipment_data = load_json("equipment_head_to_head.json")
    
    # Simple filtering: check if the country code matches Side A or Side B in any comparison
    # In a real scenario, we'd have a separate equipment.json, but for now we filter comparisons
    results = []
    for entry in equipment_data:
        if entry["side_a"]["country"] == code:
            results.append(entry["side_a"])
        elif entry["side_b"]["country"] == code:
            results.append(entry["side_b"])
            
    return results
