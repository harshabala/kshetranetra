from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict

router = APIRouter(
    prefix="/calculator",
    tags=["calculator"]
)

# ... existing code ...

@router.get("/")
async def get_calculator_summary():
    """Retrieve summary military data for the front-page calculator stats (NATO/CSTO)."""
    nato = combine_forces(NATO_MEMBERS)
    csto = combine_forces(CSTO_MEMBERS)
    return {
        "nato_personnel": f"{nato['personnel'] / 1000000:.1f}M",
        "csto_personnel": f"{csto['personnel'] / 1000000:.1f}M",
        "nato_budget": f"{nato['budget']:.1f}B",
        "csto_budget": f"{csto['budget']:.1f}B",
        "advisor_info": "Advisor uses heuristic modeling based on Lanchester's Square Law."
    }

class CompareRequest(BaseModel):
    side_a: List[str]
    side_b: List[str]

MILITARY_FORCES = {
    "USA": {"personnel": 1328000, "tanks": 5500, "artillery": 1000, "aircraft": 13200, "naval": 480, "submarines": 68, "nukes": 5500, "budget": 916},
    "CHN": {"personnel": 2035000, "tanks": 5000, "artillery": 3000, "aircraft": 3300, "naval": 370, "submarines": 60, "nukes": 500, "budget": 296},
    "RUS": {"personnel": 1100000, "tanks": 12500, "artillery": 6000, "aircraft": 4200, "naval": 600, "submarines": 65, "nukes": 5580, "budget": 109},
    "IND": {"personnel": 1450000, "tanks": 4614, "artillery": 3500, "aircraft": 2210, "naval": 295, "submarines": 18, "nukes": 164, "budget": 83.6},
    "PAK": {"personnel": 651800, "tanks": 3742, "artillery": 1400, "aircraft": 1434, "naval": 114, "submarines": 9, "nukes": 170, "budget": 8.5},
    "ISR": {"personnel": 169500, "tanks": 2200, "artillery": 650, "aircraft": 612, "naval": 67, "submarines": 5, "nukes": 90, "budget": 24.4},
    "GBR": {"personnel": 152400, "tanks": 213, "artillery": 120, "aircraft": 664, "naval": 73, "submarines": 10, "nukes": 225, "budget": 74.9},
    "FRA": {"personnel": 203250, "tanks": 222, "artillery": 110, "aircraft": 1057, "naval": 121, "submarines": 10, "nukes": 290, "budget": 61.3},
    "JPN": {"personnel": 247150, "tanks": 1004, "artillery": 480, "aircraft": 1451, "naval": 155, "submarines": 22, "nukes": 0, "budget": 56.5},
    "KOR": {"personnel": 500000, "tanks": 2500, "artillery": 3000, "aircraft": 1581, "naval": 170, "submarines": 22, "nukes": 0, "budget": 48.0},
    "TUR": {"personnel": 425000, "tanks": 2229, "artillery": 1200, "aircraft": 1069, "naval": 156, "submarines": 12, "nukes": 0, "budget": 40.0},
    "DEU": {"personnel": 181000, "tanks": 295, "artillery": 110, "aircraft": 601, "naval": 64, "submarines": 6, "nukes": 0, "budget": 71.0},
    "PRK": {"personnel": 1280000, "tanks": 6645, "artillery": 10000, "aircraft": 946, "naval": 500, "submarines": 35, "nukes": 50, "budget": 4.0},
    "IRN": {"personnel": 610000, "tanks": 2000, "artillery": 2500, "aircraft": 551, "naval": 100, "submarines": 19, "nukes": 0, "budget": 10.0},
    "UKR": {"personnel": 900000, "tanks": 1000, "artillery": 2500, "aircraft": 300, "naval": 30, "submarines": 0, "nukes": 0, "budget": 30.0}
}

NATO_MEMBERS = ["USA", "GBR", "FRA", "DEU", "TUR"]
CSTO_MEMBERS = ["RUS"] # Simplified representation

def combine_forces(countries: List[str]) -> Dict:
    total = { "personnel": 0, "tanks": 0, "artillery": 0, "aircraft": 0, "naval": 0, "submarines": 0, "nukes": 0, "budget": 0 }
    for c in countries:
        if c in MILITARY_FORCES:
            f = MILITARY_FORCES[c]
            for stat in total:
                total[stat] += f[stat]
    return total

@router.get("/forces/{country_code}")
async def get_forces(country_code: str):
    """Retrieve detailed military force data for a specific country."""
    code = country_code.upper()
    if code not in MILITARY_FORCES:
        raise HTTPException(status_code=404, detail=f"No force data found for {country_code}")
    return MILITARY_FORCES[code]

@router.post("/compare")
async def compare_forces(req: CompareRequest):
    """Calculate the combined military force balance between two sides and assess ratios."""
    stats_a = combine_forces(req.side_a)
    stats_b = combine_forces(req.side_b)
    
    analysis = {}
    for stat in stats_a:
        total = stats_a[stat] + stats_b[stat]
        ratio_a = stats_a[stat] / total if total > 0 else 0.5
        advantage = "Side A" if ratio_a > 0.55 else "Side B" if ratio_a < 0.45 else "Balanced"
        analysis[stat] = {
            "side_a": stats_a[stat],
            "side_b": stats_b[stat],
            "ratio": round(ratio_a, 2),
            "advantage": advantage
        }
    
    return analysis

@router.get("/alliances/nato")
async def get_nato_forces():
    """Retrieve combined military strength of NATO member states in the database."""
    return combine_forces(NATO_MEMBERS)

@router.get("/alliances/csto")
async def get_csto_forces():
    """Retrieve combined military strength of CSTO member states in the database."""
    return combine_forces(CSTO_MEMBERS)
