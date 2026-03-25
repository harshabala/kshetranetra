from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/defense-companies", tags=["Defense Companies"])

SEED_FILE = "app/seed/defense_companies.json"

def load_companies():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_companies():
    companies = load_companies()
    return sorted(companies, key=lambda x: x.get("revenue_usd_billions", 0), reverse=True)

@router.get("/{company_name}")
async def get_company(company_name: str):
    companies = load_companies()
    for c in companies:
        if c.get("name").lower() == company_name.lower():
            return c
    raise HTTPException(status_code=404, detail="Company not found")

@router.get("/by-country/{country_code}")
async def get_companies_by_country(country_code: str):
    companies = load_companies()
    return [c for c in companies if c.get("country") == country_code.upper()]
