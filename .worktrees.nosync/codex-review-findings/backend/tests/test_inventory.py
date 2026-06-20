"""Tests for the inventory (arsenal browser) endpoints."""

import uuid

from app.models.country import Country
from app.models.military import MilitaryInventory


def _seed_country_and_inventory(db):
    """Helper to seed a test country and some inventory items.

    Uses a unique ISO code (XTS) to avoid collisions with seed data
    that may be present in the test database from other tests.
    """
    country = Country(
        id=uuid.uuid4(),
        name="Testland",
        iso_code="XTS",
        region="Test Region",
        defense_budget_usd=75.0e9,
    )
    db.add(country)
    db.flush()

    items = [
        MilitaryInventory(
            country_id=country.id,
            domain="army",
            category="tank",
            equipment_name="T-90S Bhishma (MBT)",
            count=1100,
            source="iiss",
        ),
        MilitaryInventory(
            country_id=country.id,
            domain="air",
            category="combat_aircraft",
            equipment_name="Su-30MKI (Fighter)",
            count=272,
            source="iiss",
        ),
        MilitaryInventory(
            country_id=country.id,
            domain="navy",
            category="aircraft_carrier",
            equipment_name="INS Vikrant (Aircraft Carrier)",
            count=1,
            source="iiss",
        ),
    ]
    for item in items:
        db.add(item)
    db.flush()

    return country


def test_inventory_overview(db):
    """Overview endpoint returns countries with equipment counts."""
    from app.routers.inventory import list_inventory_overview

    # Seed data
    _seed_country_and_inventory(db)

    # Mock depends by passing db directly
    result = list_inventory_overview(db=db)

    assert len(result) >= 1
    india = next((c for c in result if c["iso_code"] == "XTS"), None)
    assert india is not None
    assert india["name"] == "Testland"
    assert india["total_equipment"] == 1100 + 272 + 1
    assert "tank" in india["category_counts"]
    assert india["category_counts"]["tank"] == 1100


def test_country_inventory_detail(db):
    """Country detail endpoint returns equipment grouped by branch with specs."""
    from app.routers.inventory import get_country_inventory

    _seed_country_and_inventory(db)

    result = get_country_inventory(country_iso="XTS", db=db)

    assert result["country"]["name"] == "Testland"
    assert result["country"]["iso_code"] == "XTS"
    assert result["defense_budget_usd"] == 75.0e9
    # XTS is a test country not in PERSONNEL_DATA, so total is 0
    assert result["total_personnel"] == 0

    # Check equipment_by_branch has entries
    army = result["equipment_by_branch"]["army"]
    navy = result["equipment_by_branch"]["navy"]
    air_force = result["equipment_by_branch"]["air_force"]

    # T-90S should be in army
    tank = next((e for e in army if "T-90S" in e["item_name"]), None)
    assert tank is not None
    assert tank["quantity"] == 1100
    assert tank["category"] == "Main Battle Tank"
    assert tank["specs"]  # Should have specs dict
    assert tank["description"]  # Should have description
    assert tank["origin_country"]  # Should have origin

    # Su-30MKI should be in air_force
    su30 = next((e for e in air_force if "Su-30MKI" in e["item_name"]), None)
    assert su30 is not None
    assert su30["quantity"] == 272

    # INS Vikrant should be in navy
    vikrant = next((e for e in navy if "Vikrant" in e["item_name"]), None)
    assert vikrant is not None
    assert vikrant["quantity"] == 1


def test_country_inventory_not_found(db):
    """Returns 404 for unknown country."""
    from fastapi import HTTPException
    from app.routers.inventory import get_country_inventory

    import pytest

    with pytest.raises(HTTPException) as exc_info:
        get_country_inventory(country_iso="ZZZ", db=db)
    assert exc_info.value.status_code == 404
