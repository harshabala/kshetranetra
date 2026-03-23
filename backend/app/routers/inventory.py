"""Inventory router — military equipment browser endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.country import Country
from app.models.military import MilitaryInventory
from app.seed.equipment_specs import (
    COUNTRY_FLAGS,
    EQUIPMENT_DATABASE,
    PERSONNEL_DATA,
    get_equipment_specs,
)

router = APIRouter(tags=["inventory"])

# Branch mapping from domain stored in DB to display name
DOMAIN_TO_BRANCH: dict[str, str] = {
    "army": "army",
    "navy": "navy",
    "air": "air_force",
}


@router.get("/inventory")
def list_inventory_overview(db: Session = Depends(get_db)):
    """List all countries with equipment summary counts by category."""
    countries = (
        db.query(Country)
        .filter(Country.is_current.is_(True))
        .order_by(Country.name)
        .all()
    )

    result = []
    for country in countries:
        items = (
            db.query(MilitaryInventory)
            .filter(
                MilitaryInventory.country_id == country.id,
                MilitaryInventory.is_current.is_(True),
                MilitaryInventory.category != "personnel",
            )
            .all()
        )

        if not items:
            continue

        category_counts: dict[str, int] = {}
        total_equipment = 0
        for item in items:
            cat = item.category
            category_counts[cat] = category_counts.get(cat, 0) + item.count
            total_equipment += item.count

        personnel = PERSONNEL_DATA.get(country.iso_code, {})
        total_personnel = sum(personnel.values())

        result.append(
            {
                "iso_code": country.iso_code,
                "name": country.name,
                "region": country.region,
                "flag": COUNTRY_FLAGS.get(country.iso_code, ""),
                "defense_budget_usd": country.defense_budget_usd,
                "total_equipment": total_equipment,
                "total_personnel": total_personnel,
                "category_counts": category_counts,
            }
        )

    # Sort by total equipment descending
    result.sort(key=lambda c: c["total_equipment"], reverse=True)
    return result


# ── Category labels used for comparison aggregation ────────────────
COMPARE_CATEGORIES = ["tanks", "aircraft", "ships", "submarines", "helicopters", "missiles"]

# Map DB category strings to comparison bucket
_CATEGORY_BUCKET: dict[str, str] = {
    "tank": "tanks",
    "combat_aircraft": "aircraft",
    "fighter": "aircraft",
    "bomber": "aircraft",
    "transport_aircraft": "aircraft",
    "attack_aircraft": "aircraft",
    "ship": "ships",
    "destroyer": "ships",
    "frigate": "ships",
    "corvette": "ships",
    "aircraft_carrier": "ships",
    "patrol_vessel": "ships",
    "amphibious": "ships",
    "submarine": "submarines",
    "helicopter": "helicopters",
    "attack_helicopter": "helicopters",
    "transport_helicopter": "helicopters",
    "missile": "missiles",
    "ballistic_missile": "missiles",
    "cruise_missile": "missiles",
    "sam": "missiles",
    "artillery": "tanks",  # lumped with land power
    "ifv": "tanks",
    "apc": "tanks",
    "air_defense": "missiles",
    "drone": "aircraft",
}


def _bucket_for(category: str) -> str | None:
    """Return the comparison bucket for a DB category string."""
    lower = category.lower().replace(" ", "_")
    if lower in _CATEGORY_BUCKET:
        return _CATEGORY_BUCKET[lower]
    # Try partial match
    for key, bucket in _CATEGORY_BUCKET.items():
        if key in lower or lower in key:
            return bucket
    return None


def _build_country_comparison(country: Country, items: list[MilitaryInventory]) -> dict:
    """Build a comparison record for a single country."""
    personnel = PERSONNEL_DATA.get(country.iso_code, {})
    total_personnel = sum(personnel.values())

    equipment_totals: dict[str, int] = {cat: 0 for cat in COMPARE_CATEGORIES}
    by_category: dict[str, list[dict]] = {cat: [] for cat in COMPARE_CATEGORIES}

    for item in items:
        bucket = _bucket_for(item.category)
        if bucket is None:
            continue
        equipment_totals[bucket] += item.count
        specs_data = get_equipment_specs(item.equipment_name)
        by_category[bucket].append({
            "name": item.equipment_name,
            "count": item.count,
            "category": specs_data["category"] if specs_data else item.category,
        })

    # Sort each category list by count descending
    for cat_list in by_category.values():
        cat_list.sort(key=lambda x: x["count"], reverse=True)

    return {
        "iso": country.iso_code,
        "name": country.name,
        "flag": COUNTRY_FLAGS.get(country.iso_code, ""),
        "personnel": total_personnel,
        "personnel_by_branch": personnel,
        "defense_budget": country.defense_budget_usd or 0,
        "equipment_totals": equipment_totals,
        "by_category": by_category,
    }


def _generate_advantages(countries: list[dict]) -> dict[str, list[str]]:
    """Generate algorithmic advantage comparisons between each pair of countries."""
    advantages: dict[str, list[str]] = {}

    label_map = {
        "tanks": "armored vehicles",
        "aircraft": "combat aircraft",
        "ships": "naval vessels",
        "submarines": "submarines",
        "helicopters": "helicopters",
        "missiles": "missile systems",
    }

    for i, a in enumerate(countries):
        for j, b in enumerate(countries):
            if i == j:
                continue
            key = f"{a['iso']}_vs_{b['iso']}"
            adv_list: list[str] = []

            # Personnel comparison
            if a["personnel"] > b["personnel"]:
                diff = a["personnel"] - b["personnel"]
                adv_list.append(f"+{diff:,} more active personnel")

            # Budget comparison
            if a["defense_budget"] > b["defense_budget"]:
                ratio = a["defense_budget"] / max(b["defense_budget"], 1)
                adv_list.append(f"{ratio:.1f}x higher defense budget")

            # Equipment comparisons
            for cat in COMPARE_CATEGORIES:
                a_count = a["equipment_totals"].get(cat, 0)
                b_count = b["equipment_totals"].get(cat, 0)
                if a_count > b_count and a_count > 0:
                    diff = a_count - b_count
                    adv_list.append(f"+{diff:,} more {label_map.get(cat, cat)}")

            if adv_list:
                advantages[key] = adv_list

    return advantages


@router.get("/inventory/compare")
def compare_inventories(
    countries: str = Query(..., description="Comma-separated ISO codes, e.g. IND,CHN,PAK"),
    db: Session = Depends(get_db),
):
    """Compare military inventories of 2-4 countries side-by-side."""
    iso_codes = [c.strip().upper() for c in countries.split(",") if c.strip()]

    if len(iso_codes) < 2:
        raise HTTPException(status_code=400, detail="At least 2 countries required")
    if len(iso_codes) > 4:
        raise HTTPException(status_code=400, detail="Maximum 4 countries allowed")

    results: list[dict] = []
    for iso in iso_codes:
        country = (
            db.query(Country)
            .filter(Country.iso_code == iso, Country.is_current.is_(True))
            .first()
        )
        if not country:
            raise HTTPException(status_code=404, detail=f"Country not found: {iso}")

        items = (
            db.query(MilitaryInventory)
            .filter(
                MilitaryInventory.country_id == country.id,
                MilitaryInventory.is_current.is_(True),
                MilitaryInventory.category != "personnel",
            )
            .all()
        )
        results.append(_build_country_comparison(country, items))

    return {
        "countries": results,
        "advantages": _generate_advantages(results),
    }


@router.get("/inventory/{country_iso}")
def get_country_inventory(country_iso: str, db: Session = Depends(get_db)):
    """Detailed inventory for a single country, grouped by branch."""
    country = (
        db.query(Country)
        .filter(
            Country.iso_code == country_iso.upper(),
            Country.is_current.is_(True),
        )
        .first()
    )

    if not country:
        raise HTTPException(status_code=404, detail="Country not found")

    items = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.is_current.is_(True),
            MilitaryInventory.category != "personnel",
        )
        .order_by(MilitaryInventory.count.desc())
        .all()
    )

    personnel = PERSONNEL_DATA.get(country.iso_code, {})
    total_personnel = sum(personnel.values())

    # Group by branch
    equipment_by_branch: dict[str, list] = {
        "army": [],
        "navy": [],
        "air_force": [],
    }

    for item in items:
        branch = DOMAIN_TO_BRANCH.get(item.domain, "army")
        specs_data = get_equipment_specs(item.equipment_name)

        # If we have specs data, use the branch from specs (more accurate)
        if specs_data:
            branch = specs_data.get("branch", branch)

        entry = {
            "item_name": item.equipment_name,
            "category": specs_data["category"] if specs_data else item.category,
            "quantity": item.count,
            "origin_country": specs_data["origin_country"] if specs_data else "",
            "year_inducted": specs_data["year_inducted"] if specs_data else None,
            "status": specs_data["status"] if specs_data else "Active",
            "specs": specs_data["specs"] if specs_data else {},
            "description": specs_data["description"] if specs_data else "",
            "icon": specs_data["icon"] if specs_data else "other",
        }
        equipment_by_branch[branch].append(entry)

    return {
        "country": {
            "name": country.name,
            "iso_code": country.iso_code,
            "region": country.region,
            "flag": COUNTRY_FLAGS.get(country.iso_code, ""),
        },
        "defense_budget_usd": country.defense_budget_usd,
        "total_personnel": total_personnel,
        "personnel_by_branch": personnel,
        "equipment_by_branch": equipment_by_branch,
    }
