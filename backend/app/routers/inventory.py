"""Inventory router — military equipment browser endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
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
