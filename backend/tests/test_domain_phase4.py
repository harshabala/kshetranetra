"""Phase 4: DB-backed domain routers with JSON fallback."""

import uuid

from app.models.base_model import MilitaryBase
from app.models.exercise import MilitaryExercise
from app.models.force_profile import CountryForceProfile
from app.models.sanction import Sanction
from app.models.treaty import Treaty


def test_sanctions_json_fallback(client_db, auth_headers):
    resp = client_db.get("/api/sanctions/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) >= 1
    assert "target_country" in data[0]


def test_sanctions_db_regime(client_db, db, auth_headers):
    db.query(Sanction).delete()
    db.add(
        Sanction(
            id=uuid.uuid4(),
            name="Sanctions regime — TST",
            sanction_type="regime",
            imposing_entity="multi",
            target_countries=["TST"],
            status="active",
            impact_assessment={
                "target_country": "TST",
                "imposing_bodies": [{"name": "US", "type": "economic", "sectors_affected": [], "key_measures": [], "date_imposed": "2020-01-01"}],
                "impact_assessment": {"gdp_impact_percent": -1.0, "trade_reduction_percent": 5.0, "defense_procurement_impact": "low"},
                "evasion_methods": [],
                "enforcement_gaps": [],
            },
        )
    )
    db.commit()
    resp = client_db.get("/api/sanctions/TST", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["target_country"] == "TST"


def test_forces_db_profile(client_db, db, auth_headers):
    db.query(CountryForceProfile).delete()
    db.add(
        CountryForceProfile(
            id=uuid.uuid4(),
            country_iso="TST",
            branch="air",
            payload={"country_code": "TST", "aircraft": 42, "name": "Test Air Force"},
        )
    )
    db.commit()
    resp = client_db.get("/api/forces/air/TST", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["aircraft"] == 42


def test_bases_db_metadata(client_db, db, auth_headers):
    db.query(MilitaryBase).delete()
    db.add(
        MilitaryBase(
            id=uuid.uuid4(),
            name="Test Base",
            country_iso="TST",
            base_type="air_base",
            branch="air",
            lat=1.0,
            lng=2.0,
            status="operational",
            metadata_json={
                "name": "Test Base",
                "country_code": "TST",
                "lat": 1.0,
                "lng": 2.0,
                "type": "air_base",
                "branch": "USAF",
                "status": "operational",
            },
        )
    )
    db.commit()
    resp = client_db.get("/api/global-bases/", headers=auth_headers)
    assert resp.status_code == 200
    names = [b["name"] for b in resp.json()]
    assert "Test Base" in names


def test_bases_admin_create(client_db, db, admin_headers):
    db.query(MilitaryBase).delete()
    db.commit()
    payload = {
        "name": "Admin Test Base",
        "country_code": "TST",
        "lat": 10.0,
        "lng": 20.0,
        "type": "air_base",
        "branch": "air_force",
        "status": "operational",
    }
    resp = client_db.post("/api/global-bases/", headers=admin_headers, json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Admin Test Base"
    assert data["country_code"] == "TST"


def test_bases_admin_delete(client_db, db, admin_headers, auth_headers):
    db.query(MilitaryBase).delete()
    db.commit()
    payload = {
        "name": "Delete Me Base",
        "country_code": "TST",
        "lat": 1.0,
        "lng": 2.0,
        "type": "naval_base",
        "branch": "navy",
    }
    create_resp = client_db.post("/api/global-bases/", headers=admin_headers, json=payload)
    assert create_resp.status_code == 201

    delete_resp = client_db.delete("/api/global-bases/Delete Me Base", headers=admin_headers)
    assert delete_resp.status_code == 204

    list_resp = client_db.get("/api/global-bases/", headers=auth_headers)
    assert list_resp.status_code == 200
    names = [b["name"] for b in list_resp.json()]
    assert "Delete Me Base" not in names


def test_exercises_admin_create(client_db, db, admin_headers):
    db.query(MilitaryExercise).delete()
    db.commit()
    payload = {
        "name": "Admin Test Exercise",
        "type": "joint",
        "participants": ["USA", "TST"],
        "location": "Pacific Ocean",
        "start_date": "2025-01-15",
        "status": "planned",
    }
    resp = client_db.post("/api/exercises/", headers=admin_headers, json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Admin Test Exercise"
    assert data["type"] == "joint"
    assert "TST" in data["participants"]


def test_exercises_admin_delete(client_db, db, admin_headers, auth_headers):
    db.query(MilitaryExercise).delete()
    db.commit()
    payload = {
        "name": "Delete Me Exercise",
        "type": "naval",
        "participants": ["TST"],
    }
    create_resp = client_db.post("/api/exercises/", headers=admin_headers, json=payload)
    assert create_resp.status_code == 201

    delete_resp = client_db.delete("/api/exercises/Delete Me Exercise", headers=admin_headers)
    assert delete_resp.status_code == 204

    list_resp = client_db.get("/api/exercises/", headers=auth_headers)
    assert list_resp.status_code == 200
    names = [ex["name"] for ex in list_resp.json()]
    assert "Delete Me Exercise" not in names


def test_treaties_admin_create(client_db, db, admin_headers):
    db.query(Treaty).delete()
    db.commit()
    payload = {
        "name": "Admin Test Treaty",
        "type": "arms_control",
        "signatories": ["USA", "TST"],
        "status": "active",
        "integrity_score": 0.9,
    }
    resp = client_db.post("/api/treaties/", headers=admin_headers, json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Admin Test Treaty"
    assert data["type"] == "arms_control"
    assert data["status"] == "active"


def test_treaties_admin_delete(client_db, db, admin_headers, auth_headers):
    db.query(Treaty).delete()
    db.commit()
    payload = {
        "name": "Delete Me Treaty",
        "type": "trade",
        "signatories": 2,
    }
    create_resp = client_db.post("/api/treaties/", headers=admin_headers, json=payload)
    assert create_resp.status_code == 201

    delete_resp = client_db.delete("/api/treaties/Delete Me Treaty", headers=admin_headers)
    assert delete_resp.status_code == 204

    list_resp = client_db.get("/api/treaties/", headers=auth_headers)
    assert list_resp.status_code == 200
    names = [t["name"] for t in list_resp.json()]
    assert "Delete Me Treaty" not in names