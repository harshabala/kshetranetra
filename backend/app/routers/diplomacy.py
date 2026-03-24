from fastapi import APIRouter, HTTPException
from typing import List, Optional

router = APIRouter(
    prefix="/api/diplomacy",
    tags=["diplomacy"]
)

DIPLOMATIC_RELATIONS = [
    {"country_a": "USA", "country_b": "CHN", "relationship": "rival", "trade_volume_usd_billions": 664, "diplomatic_channels": "limited", "treaties": ["WTO", "Paris Agreement"]},
    {"country_a": "USA", "country_b": "RUS", "relationship": "hostile", "trade_volume_usd_billions": 5, "diplomatic_channels": "frozen", "treaties": ["New START (Suspended)"]},
    {"country_a": "IND", "country_b": "PAK", "relationship": "at_war", "trade_volume_usd_billions": 0.5, "diplomatic_channels": "severed", "treaties": ["Indus Waters Treaty"]},
    {"country_a": "IND", "country_b": "CHN", "relationship": "hostile", "trade_volume_usd_billions": 118, "diplomatic_channels": "limited", "treaties": ["Border Peace & Tranquility"]},
    {"country_a": "USA", "country_b": "IND", "relationship": "friendly", "trade_volume_usd_billions": 190, "diplomatic_channels": "open", "treaties": ["iCET", "QUAD"]},
    {"country_a": "ISR", "country_b": "IRN", "relationship": "at_war", "trade_volume_usd_billions": 0, "diplomatic_channels": "severed", "treaties": ["None"]},
    {"country_a": "USA", "country_b": "ISR", "relationship": "allied", "trade_volume_usd_billions": 50, "diplomatic_channels": "open", "treaties": ["FMF Agreement", "10-Year MoU"]},
    {"country_a": "RUS", "country_b": "CHN", "relationship": "friendly", "trade_volume_usd_billions": 240, "diplomatic_channels": "open", "treaties": ["Comprehensive Strategic Partnership"]},
    {"country_a": "KOR", "country_b": "PRK", "relationship": "at_war", "trade_volume_usd_billions": 0, "diplomatic_channels": "frozen", "treaties": ["1953 Armistice"]},
    {"country_a": "JPN", "country_b": "CHN", "relationship": "rival", "trade_volume_usd_billions": 350, "diplomatic_channels": "limited", "treaties": ["Treaty of Peace and Friendship"]},
    {"country_a": "USA", "country_b": "JPN", "relationship": "allied", "trade_volume_usd_billions": 220, "diplomatic_channels": "open", "treaties": ["Security Treaty", "IPEF"]},
    {"country_a": "USA", "country_b": "GBR", "relationship": "allied", "trade_volume_usd_billions": 150, "diplomatic_channels": "open", "treaties": ["AUKUS", "Special Relationship"]},
    {"country_a": "FRA", "country_b": "DEU", "relationship": "allied", "trade_volume_usd_billions": 180, "diplomatic_channels": "open", "treaties": ["Avis de Paris", "EU Treaties"]},
    {"country_a": "TUR", "country_b": "GRE", "relationship": "rival", "trade_volume_usd_billions": 6, "diplomatic_channels": "limited", "treaties": ["NATO Partnership"]},
    {"country_a": "SAU", "country_b": "IRN", "relationship": "hostile", "trade_volume_usd_billions": 0, "diplomatic_channels": "limited", "treaties": ["Rapprochement Deal"]},
    {"country_a": "TWN", "country_b": "CHN", "relationship": "at_war", "trade_volume_usd_billions": 200, "diplomatic_channels": "severed", "treaties": ["ECFA"]},
    {"country_a": "AUS", "country_b": "CHN", "relationship": "neutral", "trade_volume_usd_billions": 300, "diplomatic_channels": "open", "treaties": ["ChAFTA"]},
    {"country_a": "USA", "country_b": "SAU", "relationship": "friendly", "trade_volume_usd_billions": 40, "diplomatic_channels": "open", "treaties": ["Defense Cooperation"]},
    {"country_a": "FRA", "country_b": "GBR", "relationship": "allied", "trade_volume_usd_billions": 100, "diplomatic_channels": "open", "treaties": ["Lancaster House Treaties"]},
    {"country_a": "USA", "country_b": "KOR", "relationship": "allied", "trade_volume_usd_billions": 185, "diplomatic_channels": "open", "treaties": ["Mutual Defense Treaty"]}
]

@router.get("/")
async def get_all_relations():
    """Retrieve all tracked bilateral strategic relationships."""
    return DIPLOMATIC_RELATIONS

@router.get("/{country_a}/{country_b}")
async def get_bilateral_relation(country_a: str, country_b: str):
    """Retrieve specific bilateral relationship between two countries."""
    code_a = country_a.upper()
    code_b = country_b.upper()
    
    result = next((r for r in DIPLOMATIC_RELATIONS if (r["country_a"] == code_a and r["country_b"] == code_b) or (r["country_a"] == code_b and r["country_b"] == code_a)), None)
    
    if not result:
        raise HTTPException(status_code=404, detail=f"No diplomatic relationship data found for {country_a} and {country_b}")
    return result

@router.get("/allies/{country_code}")
async def get_allies(country_code: str):
    """Retrieve all countries currently allied with the target country."""
    code = country_code.upper()
    allies = []
    for r in DIPLOMATIC_RELATIONS:
        if r["relationship"] == "allied":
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
    for r in DIPLOMATIC_RELATIONS:
        if r["relationship"] in ["hostile", "at_war"]:
            if r["country_a"] == code:
                hostiles.append(r["country_b"])
            elif r["country_b"] == code:
                hostiles.append(r["country_a"])
    return hostiles
