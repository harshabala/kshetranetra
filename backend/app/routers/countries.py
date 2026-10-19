from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict

from app.routers.seed_json import load_package_seed

router = APIRouter(
    prefix="/countries",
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

def load_json(filename: str):
    return load_package_seed(filename, missing="empty")

def _by_code(rows: list[dict], key: str, code: str) -> dict | None:
    return next((row for row in rows if row.get(key) == code), None)


def _format_budget(usd_bn: float | None) -> str | None:
    return None if usd_bn is None else f"${usd_bn:,.1f}B"


@router.get("/")
async def get_all_countries():
    """Retrieve basic info for all supported countries."""
    supply_data = load_json("supply_chains.json")
    countries = []
    for code, info in COUNTRY_INFO.items():
        supply = _by_code(supply_data, "country_code", code) or {}
        countries.append(
            {"code": code, **info, "budget": _format_budget(supply.get("defense_budget_usd_billions"))}
        )
    return countries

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
    country_supply = _by_code(supply_data, "country_code", code)
    if country_supply:
        profile["intelligence"]["economic"] = {
            "defense_budget_usd_bn": country_supply.get("defense_budget_usd_billions"),
            "primary_suppliers": country_supply.get("key_suppliers"),
            "critical_dependencies": country_supply.get("vulnerabilities")
        }

    # Pull Nuclear Forces Data
    nuke_data = load_json("nuclear_forces.json")
    country_nukes = _by_code(nuke_data, "country_code", code)
    if country_nukes:
        profile["intelligence"]["nuclear"] = {
            "total_warheads": country_nukes.get("estimated_warheads_total"),
            "delivery_systems": country_nukes.get("delivery_systems"),
            "doctrine": country_nukes.get("nuclear_doctrine")
        }

    # Pull Cyber Capabilities
    cyber_data = load_json("cyber_capabilities.json")
    country_cyber = _by_code(cyber_data, "country", code)
    if country_cyber:
        profile["intelligence"]["cyber"] = {
            "offensive_tier": country_cyber.get("offensive_capability"),
            "defensive_tier": country_cyber.get("defensive_capability"),
            "focus_areas": country_cyber.get("specializations")
        }

    return profile

@router.get("/{country_code}/equipment")
async def get_country_equipment(country_code: str):
    """Retrieve equipment inventory and technical specifications for a specific country."""
    code = country_code.upper()
    equipment_data = load_json("equipment_head_to_head.json")
    
    # Simple filtering: collect either system of a matchup that belongs to this country
    # In a real scenario, we'd have a separate equipment.json, but for now we filter comparisons
    results = []
    for entry in equipment_data:
        for side in ("system_a", "system_b"):
            system = entry.get(side) or {}
            if system.get("country") == code:
                results.append(system)

    return results
