"""Tests for SIPRI and IISS military data import adapters."""

from datetime import datetime, timezone

from app.models.country import Country
from app.models.military import MilitaryInventory
from app.services.ingestion.sipri import (
    SipriTransferRecord,
    fetch_sipri_transfers,
    persist_sipri_transfers,
)
from app.services.ingestion.iiss import (
    IISSForceRecord,
    fetch_iiss_force_data,
    persist_iiss_records,
)
from app.services.enrichment_scheduler import VALID_SOURCES


# ── SIPRI Tests ────────────────────────────────────────────


def test_sipri_fetch_returns_records():
    records = fetch_sipri_transfers()
    assert len(records) > 0
    assert all(isinstance(r, SipriTransferRecord) for r in records)


def test_sipri_fetch_filters_by_country():
    records = fetch_sipri_transfers(countries=["IND"])
    assert len(records) > 0
    assert all(r.recipient == "IND" or r.supplier == "IND" for r in records)


def test_sipri_fetch_filters_by_year():
    records = fetch_sipri_transfers(years=[2024])
    assert len(records) > 0
    assert all(r.year == 2024 for r in records)


def test_sipri_seed_has_expected_countries():
    records = fetch_sipri_transfers()
    countries_present = {r.recipient for r in records}
    for iso in ("IND", "CHN", "PAK", "USA", "RUS", "GBR", "FRA", "ISR"):
        assert iso in countries_present, f"{iso} missing from SIPRI seed data"


def test_sipri_persist_creates_inventory_rows(db):
    country = Country(
        name="Testland",
        iso_code="TST",
        is_current=True,
        valid_from=datetime.now(timezone.utc),
        source="test",
    )
    db.add(country)
    db.flush()

    records = [
        SipriTransferRecord(
            supplier="USA", recipient="TST", year=2024,
            weapon_type="combat_aircraft", weapon_name="F-99 Phantom",
            quantity=10, description="Test fighter", tiv_value=500.0,
        ),
    ]

    count = persist_sipri_transfers(db, records)
    assert count == 1

    inventory = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "F-99 Phantom",
            MilitaryInventory.is_current.is_(True),
        )
        .first()
    )
    assert inventory is not None
    assert inventory.count == 10
    assert inventory.source == "sipri"
    assert inventory.domain == "air"
    assert inventory.valid_to is None


def test_sipri_persist_scd_type2_update(db):
    """When count changes, old record is closed and new one inserted."""
    country = Country(
        name="Testland2",
        iso_code="TS2",
        is_current=True,
        valid_from=datetime.now(timezone.utc),
        source="test",
    )
    db.add(country)
    db.flush()

    # First insert
    records_v1 = [
        SipriTransferRecord(
            supplier="USA", recipient="TS2", year=2024,
            weapon_type="tank", weapon_name="M1X Super",
            quantity=50, description="Test tank", tiv_value=250.0,
        ),
    ]
    persist_sipri_transfers(db, records_v1)

    # Update with different count
    records_v2 = [
        SipriTransferRecord(
            supplier="USA", recipient="TS2", year=2024,
            weapon_type="tank", weapon_name="M1X Super",
            quantity=75, description="Test tank upgraded fleet", tiv_value=375.0,
        ),
    ]
    persist_sipri_transfers(db, records_v2)

    # Check: old record closed
    all_rows = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "M1X Super",
        )
        .all()
    )
    assert len(all_rows) == 2

    old = [r for r in all_rows if not r.is_current]
    new = [r for r in all_rows if r.is_current]

    assert len(old) == 1
    assert len(new) == 1
    assert old[0].count == 50
    assert old[0].valid_to is not None
    assert new[0].count == 75
    assert new[0].valid_to is None


def test_sipri_persist_skips_unchanged(db):
    """If count is the same, no new record is inserted."""
    country = Country(
        name="Testland3",
        iso_code="TS3",
        is_current=True,
        valid_from=datetime.now(timezone.utc),
        source="test",
    )
    db.add(country)
    db.flush()

    records = [
        SipriTransferRecord(
            supplier="USA", recipient="TS3", year=2024,
            weapon_type="missile", weapon_name="BGM-999",
            quantity=20, description="Test missile", tiv_value=100.0,
        ),
    ]
    persist_sipri_transfers(db, records)
    # Same data again
    count = persist_sipri_transfers(db, records)
    assert count == 0

    all_rows = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "BGM-999",
        )
        .all()
    )
    assert len(all_rows) == 1


# ── IISS Tests ─────────────────────────────────────────────


def test_iiss_fetch_returns_records():
    records = fetch_iiss_force_data()
    assert len(records) > 0
    assert all(isinstance(r, IISSForceRecord) for r in records)


def test_iiss_fetch_filters_by_country():
    records = fetch_iiss_force_data(countries=["USA"])
    assert len(records) > 0
    assert all(r.country_iso == "USA" for r in records)


def test_iiss_seed_has_expected_countries():
    records = fetch_iiss_force_data()
    countries_present = {r.country_iso for r in records}
    for iso in ("IND", "CHN", "PAK", "USA", "RUS", "GBR", "FRA", "ISR"):
        assert iso in countries_present, f"{iso} missing from IISS seed data"


def test_iiss_seed_has_personnel_and_equipment():
    records = fetch_iiss_force_data(countries=["IND"])
    assert any(r.branch == "army" and r.personnel_count > 1_000_000 for r in records)
    assert any(r.branch == "air_force" and "Su-30MKI (Fighter)" in r.equipment for r in records)


def test_iiss_persist_creates_inventory_rows(db):
    country = Country(
        name="Testland4",
        iso_code="TS4",
        is_current=True,
        valid_from=datetime.now(timezone.utc),
        source="test",
    )
    db.add(country)
    db.flush()

    records = [
        IISSForceRecord(
            country_iso="TS4",
            branch="army",
            personnel_count=50_000,
            equipment={"TestTank Mk.1 (MBT)": 100, "TestAPC Mk.2 (APC)": 200},
            defense_budget_usd=5.0e9,
            year=2024,
        ),
    ]

    count = persist_iiss_records(db, records)
    # 1 personnel + 2 equipment = 3 records
    assert count == 3

    personnel = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "Active Personnel (army)",
            MilitaryInventory.is_current.is_(True),
        )
        .first()
    )
    assert personnel is not None
    assert personnel.count == 50_000

    tank = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "TestTank Mk.1 (MBT)",
            MilitaryInventory.is_current.is_(True),
        )
        .first()
    )
    assert tank is not None
    assert tank.count == 100
    assert tank.source == "iiss"


def test_iiss_persist_scd_type2_update(db):
    """When count changes, old record is closed and new one inserted."""
    country = Country(
        name="Testland5",
        iso_code="TS5",
        is_current=True,
        valid_from=datetime.now(timezone.utc),
        source="test",
    )
    db.add(country)
    db.flush()

    # First insert
    records_v1 = [
        IISSForceRecord(
            country_iso="TS5", branch="navy", personnel_count=10_000,
            equipment={"TestFrigate (Frigate)": 3},
        ),
    ]
    persist_iiss_records(db, records_v1)

    # Update with different count
    records_v2 = [
        IISSForceRecord(
            country_iso="TS5", branch="navy", personnel_count=12_000,
            equipment={"TestFrigate (Frigate)": 5},
        ),
    ]
    persist_iiss_records(db, records_v2)

    # Check personnel SCD
    all_personnel = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "Active Personnel (navy)",
        )
        .all()
    )
    assert len(all_personnel) == 2
    old_p = [r for r in all_personnel if not r.is_current]
    new_p = [r for r in all_personnel if r.is_current]
    assert len(old_p) == 1
    assert old_p[0].count == 10_000
    assert old_p[0].valid_to is not None
    assert len(new_p) == 1
    assert new_p[0].count == 12_000

    # Check equipment SCD
    all_frigates = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country.id,
            MilitaryInventory.equipment_name == "TestFrigate (Frigate)",
        )
        .all()
    )
    assert len(all_frigates) == 2
    old_f = [r for r in all_frigates if not r.is_current]
    new_f = [r for r in all_frigates if r.is_current]
    assert old_f[0].count == 3
    assert new_f[0].count == 5


# ── Enrichment Scheduler Tests ─────────────────────────────


def test_enrichment_scheduler_recognizes_sipri():
    assert "sipri" in VALID_SOURCES


def test_enrichment_scheduler_recognizes_iiss():
    assert "iiss" in VALID_SOURCES


def test_enrichment_scheduler_sipri_skipped_when_disabled():
    """SIPRI refresh should return 0 when enable_sipri_refresh is False."""
    from unittest.mock import patch
    from app.services.enrichment_scheduler import _refresh_sipri

    with patch("app.services.enrichment_scheduler.settings") as mock_settings:
        mock_settings.enable_sipri_refresh = False
        result = _refresh_sipri(db=None)
        assert result == 0


def test_enrichment_scheduler_iiss_skipped_when_disabled():
    """IISS refresh should return 0 when enable_iiss_refresh is False."""
    from unittest.mock import patch
    from app.services.enrichment_scheduler import _refresh_iiss

    with patch("app.services.enrichment_scheduler.settings") as mock_settings:
        mock_settings.enable_iiss_refresh = False
        result = _refresh_iiss(db=None)
        assert result == 0
