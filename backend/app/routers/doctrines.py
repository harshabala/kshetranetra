from fastapi import APIRouter, HTTPException
import json
from pathlib import Path

router = APIRouter(prefix="/api/doctrines", tags=["doctrines"])

def load_data(domain: str):
    if domain not in ["land", "naval", "air"]:
        raise HTTPException(status_code=400, detail="Invalid domain. Choose land, naval, or air")
    seed_path = Path(__file__).parent.parent / "seed" / f"doctrine_{domain}_warfare.json"
    if not seed_path.exists():
        return []
    with open(seed_path, "r", encoding="utf-8") as f:
        return json.load(f)

@router.get("/")
async def get_all_doctrines():
    """Returns all doctrines across all domains."""
    return {
        "land": load_data("land"),
        "naval": load_data("naval"),
        "air": load_data("air")
    }

@router.get("/{domain}")
async def get_domain_doctrines(domain: str):
    """domain is 'land', 'naval', or 'air'"""
    return load_data(domain)

@router.get("/{domain}/{country_code}")
async def get_country_domain_doctrine(domain: str, country_code: str):
    """Specific country + domain"""
    data = load_data(domain)
    for doc in data:
        if doc.get("country_code", "").upper() == country_code.upper():
            return doc
    raise HTTPException(status_code=404, detail="Doctrine not found for country in specified domain")
