"""Phase 4: DB-backed domain routers with JSON fallback."""

import uuid

from app.models.base_model import MilitaryBase
from app.models.force_profile import CountryForceProfile
from app.models.sanction import Sanction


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