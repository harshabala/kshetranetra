"""Tests for DB-backed equipment inventory with seed fallback."""

import uuid

from app.models.equipment import Equipment


def test_inventory_empty_db_seed_fallback_ind(client_db, auth_headers):
    """Empty Equipment table falls back to equipment_specs for IND."""
    resp = client_db.get("/api/inventory/IND", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["country"]["iso_code"] == "IND"
    army = data["equipment_by_branch"]["army"]
    assert any("T-90S" in item["item_name"] for item in army)


def test_inventory_db_backed_when_seeded(client_db, db, auth_headers):
    """When Equipment rows exist, API returns DB-backed data."""
    db.add(
        Equipment(
            id=uuid.uuid4(),
            country_iso="TST",
            branch="army",
            category="Main Battle Tank",
            name="Test MBT Alpha",
            quantity=42,
            specs={"category": "Main Battle Tank", "branch": "army"},
            status="active",
        )
    )
    db.commit()

    resp = client_db.get("/api/inventory", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["iso_code"] == "TST"
    assert data[0]["total_equipment"] == 42

    detail = client_db.get("/api/inventory/TST", headers=auth_headers)
    assert detail.status_code == 200
    assert detail.json()["equipment_by_branch"]["army"][0]["item_name"] == "Test MBT Alpha"


def test_inventory_admin_create(client_db, admin_headers):
    """Admin can POST a new equipment record."""
    resp = client_db.post(
        "/api/inventory",
        headers=admin_headers,
        json={
            "country_iso": "TST",
            "branch": "navy",
            "category": "Destroyer",
            "name": "Admin Test Destroyer",
            "quantity": 3,
            "status": "active",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Admin Test Destroyer"
    assert data["country_iso"] == "TST"
    assert data["quantity"] == 3


def test_inventory_admin_delete(client_db, db, admin_headers):
    """Admin can DELETE an equipment record by id."""
    row_id = uuid.uuid4()
    db.add(
        Equipment(
            id=row_id,
            country_iso="DEL",
            branch="air",
            category="Fighter",
            name="Delete Me Jet",
            quantity=1,
            status="active",
        )
    )
    db.commit()

    resp = client_db.delete(f"/api/inventory/{row_id}", headers=admin_headers)
    assert resp.status_code == 204
    assert db.get(Equipment, row_id) is None