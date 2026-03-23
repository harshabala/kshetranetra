"""Tests for the force comparison / ORBAT endpoint."""

import uuid

from app.models.country import Country
from app.models.military import MilitaryInventory


def _seed_two_countries(db):
    """Seed two test countries with inventory for comparison tests."""
    country_a = Country(
        id=uuid.uuid4(),
        name="Alpha Republic",
        iso_code="AAA",
        region="Test Region",
        defense_budget_usd=80.0e9,
    )
    country_b = Country(
        id=uuid.uuid4(),
        name="Beta Federation",
        iso_code="BBB",
        region="Test Region",
        defense_budget_usd=60.0e9,
    )
    db.add(country_a)
    db.add(country_b)
    db.flush()

    items_a = [
        MilitaryInventory(
            country_id=country_a.id,
            domain="army",
            category="tank",
            equipment_name="Alpha Tank Mk.I",
            count=500,
            source="test",
        ),
        MilitaryInventory(
            country_id=country_a.id,
            domain="air",
            category="combat_aircraft",
            equipment_name="Alpha Fighter F-1",
            count=200,
            source="test",
        ),
        MilitaryInventory(
            country_id=country_a.id,
            domain="navy",
            category="submarine",
            equipment_name="Alpha Sub S-1",
            count=12,
            source="test",
        ),
    ]
    items_b = [
        MilitaryInventory(
            country_id=country_b.id,
            domain="army",
            category="tank",
            equipment_name="Beta Tank T-2",
            count=300,
            source="test",
        ),
        MilitaryInventory(
            country_id=country_b.id,
            domain="air",
            category="combat_aircraft",
            equipment_name="Beta Fighter J-7",
            count=350,
            source="test",
        ),
        MilitaryInventory(
            country_id=country_b.id,
            domain="navy",
            category="ship",
            equipment_name="Beta Frigate FF-3",
            count=25,
            source="test",
        ),
    ]
    for item in items_a + items_b:
        db.add(item)
    db.flush()

    return country_a, country_b


def test_compare_two_countries(db):
    """Compare endpoint returns structured data for two countries."""
    from app.routers.inventory import compare_inventories

    _seed_two_countries(db)

    result = compare_inventories(countries="AAA,BBB", db=db)

    assert "countries" in result
    assert "advantages" in result
    assert len(result["countries"]) == 2

    alpha = next(c for c in result["countries"] if c["iso"] == "AAA")
    beta = next(c for c in result["countries"] if c["iso"] == "BBB")

    # Alpha has 500 tanks, Beta has 300
    assert alpha["equipment_totals"]["tanks"] == 500
    assert beta["equipment_totals"]["tanks"] == 300

    # Alpha has 200 aircraft, Beta has 350
    assert alpha["equipment_totals"]["aircraft"] == 200
    assert beta["equipment_totals"]["aircraft"] == 350

    # Alpha has 12 submarines, Beta has 0
    assert alpha["equipment_totals"]["submarines"] == 12
    assert beta["equipment_totals"]["submarines"] == 0

    # Beta has 25 ships, Alpha has 0
    assert beta["equipment_totals"]["ships"] == 25
    assert alpha["equipment_totals"]["ships"] == 0


def test_advantages_generation(db):
    """Advantages are correctly generated between country pairs."""
    from app.routers.inventory import compare_inventories

    _seed_two_countries(db)

    result = compare_inventories(countries="AAA,BBB", db=db)
    advantages = result["advantages"]

    # Alpha should have advantages over Beta in tanks, submarines, budget
    aab = advantages.get("AAA_vs_BBB", [])
    assert any("tank" in a.lower() or "armored" in a.lower() for a in aab), f"Expected tank advantage, got: {aab}"
    assert any("submarine" in a.lower() for a in aab), f"Expected sub advantage, got: {aab}"
    assert any("budget" in a.lower() for a in aab), f"Expected budget advantage, got: {aab}"

    # Beta should have advantages over Alpha in aircraft, ships
    bba = advantages.get("BBB_vs_AAA", [])
    assert any("aircraft" in a.lower() for a in bba), f"Expected aircraft advantage, got: {bba}"
    assert any("naval" in a.lower() or "vessel" in a.lower() for a in bba), f"Expected ship advantage, got: {bba}"


def test_compare_requires_two_countries(db):
    """Compare endpoint rejects requests with fewer than 2 countries."""
    from fastapi import HTTPException
    from app.routers.inventory import compare_inventories
    import pytest

    with pytest.raises(HTTPException) as exc_info:
        compare_inventories(countries="AAA", db=db)
    assert exc_info.value.status_code == 400


def test_compare_unknown_country(db):
    """Compare endpoint returns 404 for unknown country."""
    from fastapi import HTTPException
    from app.routers.inventory import compare_inventories
    import pytest

    _seed_two_countries(db)

    with pytest.raises(HTTPException) as exc_info:
        compare_inventories(countries="AAA,ZZZ", db=db)
    assert exc_info.value.status_code == 404
