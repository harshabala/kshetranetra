from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/arms-deals", tags=["Arms Deals"])

SEED_FILE = "app/seed/arms_deals.json"

def load_deals():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_deals():
    return load_deals()

@router.get("/by-seller/{country_code}")
async def get_deals_by_seller(country_code: str):
    deals = load_deals()
    return [d for d in deals if d.get("seller_code") == country_code.upper()]

@router.get("/by-buyer/{country_code}")
async def get_deals_by_buyer(country_code: str):
    deals = load_deals()
    return [d for d in deals if d.get("buyer_code") == country_code.upper()]

@router.get("/stats")
async def get_stats():
    deals = load_deals()
    if not deals:
        return {"total_value": 0, "top_seller": None, "top_buyer": None, "deal_count": 0}
    
    total_value = sum(d.get("value_usd_m", 0) for d in deals)
    
    sellers = {}
    buyers = {}
    for d in deals:
        s = d.get("seller_code")
        b = d.get("buyer_code")
        v = d.get("value_usd_m", 0)
        sellers[s] = sellers.get(s, 0) + v
        buyers[b] = buyers.get(b, 0) + v
        
    top_seller = max(sellers, key=sellers.get) if sellers else None
    top_buyer = max(buyers, key=buyers.get) if buyers else None
    
    return {
        "total_value": total_value,
        "top_seller": top_seller,
        "top_buyer": top_buyer,
        "deal_count": len(deals)
    }

# Parameterised routes last so they cannot shadow the static paths above.
@router.get("/{deal_id}")
async def get_deal(deal_id: str):
    deals = load_deals()
    for deal in deals:
        if deal.get("id") == deal_id:
            return deal
    raise HTTPException(status_code=404, detail="Deal not found")
