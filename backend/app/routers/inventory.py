"""Inventory router — military equipment browser endpoints."""

from __future__ import annotations

import uuid
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.country import Country
from app.models.equipment import Equipment
from app.models.military import MilitaryInventory
from app.models.user import User
from app.schemas.equipment import EquipmentCreate, EquipmentUpdate
from app.seed.equipment_specs import (
    COUNTRY_FLAGS,
    PERSONNEL_DATA,
    get_equipment_specs,
)
from app.seed.seed_loader import flatten_seed_equipment
from app.services.domain_serializers import equipment_dict

router = APIRouter(tags=["inventory"])

COUNTRY_NAMES: dict[str, str] = {
    "IND": "India",
    "CHN": "China",
    "PAK": "Pakistan",
    "USA": "United States",
    "RUS": "Russia",
    "GBR": "United Kingdom",
    "FRA": "France",
    "ISR": "Israel",
}

BRANCH_TO_DISPLAY: dict[str, str] = {
    "army": "army",
    "navy": "navy",
    "air": "air_force",
    "air_force": "air_force",
    "space": "air_force",
    "cyber": "army",
}

# Branch mapping from domain stored in DB to display name (MilitaryInventory compare)
DOMAIN_TO_BRANCH: dict[str, str] = {
    "army": "army",
    "navy": "navy",
    "air": "air_force",
}


def get_equipment_records(db: Session) -> list[dict]:
    """Return DB-backed equipment rows, or seed fallback when the table is empty."""
    if db.query(Equipment).count() > 0:
        return [equipment_dict(row) for row in db.query(Equipment).all()]
    return flatten_seed_equipment()


def _category_bucket_key(category: str) -> str:
    return category.lower().replace(" ", "_")


def _to_equipment_item(record: dict) -> dict:
    specs_data = record.get("specs") or {}
    if not specs_data and record.get("category"):
        specs_data = {"category": record["category"]}
    return {
        "item_name": record["name"],
        "category": specs_data.get("category", record.get("category", "")),
        "quantity": record.get("quantity") or 0,
        "origin_country": specs_data.get("origin_country", ""),
        "year_inducted": specs_data.get("year_inducted"),
        "status": specs_data.get("status", record.get("status", "Active")),
        "specs": specs_data.get("specs", {}),
        "description": specs_data.get("description", ""),
        "icon": specs_data.get("icon", "other"),
    }


def _country_metadata(db: Session, iso: str) -> dict:
    country = (
        db.query(Country)
        .filter(Country.iso_code == iso, Country.is_current.is_(True))
        .first()
    )
    if country:
        return {
            "name": country.name,
            "iso_code": country.iso_code,
            "region": country.region,
            "flag": COUNTRY_FLAGS.get(country.iso_code, ""),
            "defense_budget_usd": country.defense_budget_usd,
        }
    return {
        "name": COUNTRY_NAMES.get(iso, iso),
        "iso_code": iso,
        "region": None,
        "flag": COUNTRY_FLAGS.get(iso, ""),
        "defense_budget_usd": None,
    }


@router.get("/inventory")
def list_inventory_overview(db: Session = Depends(get_db)):
    """List all countries with equipment summary counts by category."""
    by_country: dict[str, list[dict]] = defaultdict(list)
    for record in get_equipment_records(db):
        by_country[record["country_iso"].upper()].append(record)

    result = []
    for iso, items in by_country.items():
        meta = _country_metadata(db, iso)
        category_counts: dict[str, int] = {}
        total_equipment = 0
        for item in items:
            cat = _category_bucket_key(item["category"])
            qty = item.get("quantity") or 0
            category_counts[cat] = category_counts.get(cat, 0) + qty
            total_equipment += qty

        personnel = PERSONNEL_DATA.get(iso, {})
        total_personnel = sum(personnel.values())

        result.append(
            {
                "iso_code": iso,
                "name": meta["name"],
                "region": meta["region"],
                "flag": meta["flag"],
                "defense_budget_usd": meta["defense_budget_usd"],
                "total_equipment": total_equipment,
                "total_personnel": total_personnel,
                "category_counts": category_counts,
            }
        )

    result.sort(key=lambda c: (c["total_equipment"], c["name"]), reverse=True)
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
    "artillery": "tanks",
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

            if a["personnel"] > b["personnel"]:
                diff = a["personnel"] - b["personnel"]
                adv_list.append(f"+{diff:,} more active personnel")

            if a["defense_budget"] > b["defense_budget"]:
                ratio = a["defense_budget"] / max(b["defense_budget"], 1)
                adv_list.append(f"{ratio:.1f}x higher defense budget")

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


@router.post("/inventory", status_code=201)
def create_equipment(
    body: EquipmentCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    iso = body.country_iso.upper()
    existing = (
        db.query(Equipment)
        .filter(Equipment.country_iso == iso, Equipment.name == body.name)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail=f"Equipment already exists: {body.name}")

    branch = body.branch
    if branch == "air_force":
        branch = "air"

    row = Equipment(
        id=uuid.uuid4(),
        country_iso=iso,
        branch=branch,
        category=body.category,
        name=body.name,
        quantity=body.quantity,
        specs=body.specs,
        status=body.status,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return equipment_dict(row)


@router.put("/inventory/{equipment_id}")
def update_equipment(
    equipment_id: uuid.UUID,
    body: EquipmentUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = db.get(Equipment, equipment_id)
    if not row:
        raise HTTPException(status_code=404, detail="Equipment not found")

    updates = body.model_dump(exclude_unset=True)
    if "country_iso" in updates and updates["country_iso"] is not None:
        row.country_iso = updates["country_iso"].upper()
    if "branch" in updates and updates["branch"] is not None:
        branch = updates["branch"]
        row.branch = "air" if branch == "air_force" else branch
    if "category" in updates:
        row.category = updates["category"]
    if "name" in updates:
        row.name = updates["name"]
    if "quantity" in updates:
        row.quantity = updates["quantity"]
    if "specs" in updates:
        row.specs = updates["specs"]
    if "status" in updates:
        row.status = updates["status"]

    db.commit()
    db.refresh(row)
    return equipment_dict(row)


@router.delete("/inventory/{equipment_id}", status_code=204)
def delete_equipment(
    equipment_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = db.get(Equipment, equipment_id)
    if not row:
        raise HTTPException(status_code=404, detail="Equipment not found")
    db.delete(row)
    db.commit()
    return None


@router.get("/inventory/{country_iso}")
def get_country_inventory(country_iso: str, db: Session = Depends(get_db)):
    """Detailed inventory for a single country, grouped by branch."""
    iso = country_iso.upper()
    items = [r for r in get_equipment_records(db) if r["country_iso"].upper() == iso]
    if not items:
        raise HTTPException(status_code=404, detail="Country not found")

    meta = _country_metadata(db, iso)
    personnel = PERSONNEL_DATA.get(iso, {})
    total_personnel = sum(personnel.values())

    equipment_by_branch: dict[str, list] = {
        "army": [],
        "navy": [],
        "air_force": [],
    }

    for record in items:
        branch = BRANCH_TO_DISPLAY.get(record["branch"], "army")
        entry = _to_equipment_item(record)
        equipment_by_branch[branch].append(entry)

    for branch_items in equipment_by_branch.values():
        branch_items.sort(key=lambda x: x["quantity"], reverse=True)

    return {
        "country": {
            "name": meta["name"],
            "iso_code": meta["iso_code"],
            "region": meta["region"],
            "flag": meta["flag"],
        },
        "defense_budget_usd": meta["defense_budget_usd"],
        "total_personnel": total_personnel,
        "personnel_by_branch": personnel,
        "equipment_by_branch": equipment_by_branch,
    }