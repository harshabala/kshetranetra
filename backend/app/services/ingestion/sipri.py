"""SIPRI-style arms transfer adapter (curated approximations).

IMPORTANT — LICENSING: This module does NOT ship or redistribute SIPRI Arms
Transfers Database exports. Records in ``_build_seed_data()`` are hand-authored
approximations inspired by public SIPRI summaries. Official SIPRI data requires
a separate license and must be fetched at runtime by the operator.

Disabled by default (``enable_sipri_refresh=false``). See ``docs/DATA_SOURCES.md``.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.military import MilitaryInventory
from app.services.ingestion.logging import record_pull

logger = logging.getLogger(__name__)

# Domain mapping from SIPRI weapon descriptions to military_inventory domains
WEAPON_DOMAIN_MAP: dict[str, str] = {
    "combat_aircraft": "air",
    "fighter": "air",
    "multirole_aircraft": "air",
    "transport_aircraft": "air",
    "helicopter": "air",
    "uav": "air",
    "tank": "army",
    "armoured_vehicle": "army",
    "artillery": "army",
    "missile": "army",
    "air_defense": "army",
    "frigate": "navy",
    "destroyer": "navy",
    "corvette": "navy",
    "submarine": "navy",
    "aircraft_carrier": "navy",
    "patrol_vessel": "navy",
    "anti_ship_missile": "navy",
}


@dataclass(slots=True)
class SipriTransferRecord:
    """Represents a single SIPRI arms transfer record."""

    supplier: str  # ISO-3 code of supplier country
    recipient: str  # ISO-3 code of recipient country
    year: int
    weapon_type: str  # e.g. "combat_aircraft", "tank", "frigate"
    weapon_name: str  # e.g. "Su-30MKI", "T-90S"
    quantity: int
    description: str
    tiv_value: float  # SIPRI Trend Indicator Value (millions)
    status: str = "delivered"  # delivered, ordered, on_order


def fetch_sipri_transfers(
    countries: list[str] | None = None,
    years: list[int] | None = None,
) -> list[SipriTransferRecord]:
    """Return curated seed data for major arms transfers.

    Data is based on publicly available SIPRI Arms Transfers Database
    reports and summaries.  For MVP this returns static seed data;
    a future version can hit a live API.

    Args:
        countries: ISO-3 codes to filter recipients. None = all.
        years: Years to filter. None = all.

    Returns:
        List of SipriTransferRecord dataclass instances.
    """
    records = _build_seed_data()

    if countries:
        upper = {c.upper() for c in countries}
        records = [r for r in records if r.recipient in upper or r.supplier in upper]

    if years:
        year_set = set(years)
        records = [r for r in records if r.year in year_set]

    logger.info("SIPRI seed: returning %d transfer records", len(records))
    return records


def persist_sipri_transfers(db: Session, records: list[SipriTransferRecord]) -> int:
    """Upsert SIPRI transfer records into military_inventory with SCD Type 2.

    For each record:
      - Look up country by ISO code
      - Check if matching inventory exists (country + equipment_name, is_current=True)
      - If exists and count differs: close old record, insert new
      - If exists and same: skip
      - If new: insert

    Returns:
        Number of records inserted or updated.
    """
    now = datetime.now(timezone.utc)
    changes = 0

    # Cache country lookups
    country_cache: dict[str, Country | None] = {}

    for rec in records:
        country = _get_country(db, rec.recipient, country_cache)
        if country is None:
            logger.warning("Country not found for ISO %s, skipping", rec.recipient)
            continue

        domain = WEAPON_DOMAIN_MAP.get(rec.weapon_type, "army")

        # Check for existing current record
        existing = (
            db.query(MilitaryInventory)
            .filter(
                MilitaryInventory.country_id == country.id,
                MilitaryInventory.equipment_name == rec.weapon_name,
                MilitaryInventory.is_current.is_(True),
            )
            .first()
        )

        if existing:
            if existing.count == rec.quantity:
                # No change, skip
                continue
            # Close old record
            existing.valid_to = now
            existing.is_current = False

        # Insert new record
        new_row = MilitaryInventory(
            country_id=country.id,
            domain=domain,
            category=rec.weapon_type,
            equipment_name=rec.weapon_name,
            count=rec.quantity,
            quality_score=_estimate_quality(rec.tiv_value, rec.quantity),
            valid_from=now,
            valid_to=None,
            is_current=True,
            source="sipri",
        )
        db.add(new_row)
        changes += 1

    if changes:
        db.flush()

    record_pull(
        db,
        source="sipri_seed",
        entity_type="military_inventory",
        records_updated=changes,
        status="success",
    )

    logger.info("SIPRI persist: %d records upserted", changes)
    return changes


def _get_country(
    db: Session,
    iso_code: str,
    cache: dict[str, Country | None],
) -> Country | None:
    if iso_code in cache:
        return cache[iso_code]
    country = (
        db.query(Country)
        .filter(Country.iso_code == iso_code.upper(), Country.is_current.is_(True))
        .first()
    )
    cache[iso_code] = country
    return country


def _estimate_quality(tiv_value: float, quantity: int) -> float:
    """Rough quality score 0-1 based on TIV per unit."""
    if quantity <= 0:
        return 0.5
    tiv_per_unit = tiv_value / quantity
    # Scale: >100M TIV/unit = top quality, <5M = basic
    if tiv_per_unit >= 100:
        return 0.95
    if tiv_per_unit >= 50:
        return 0.85
    if tiv_per_unit >= 20:
        return 0.75
    if tiv_per_unit >= 10:
        return 0.65
    return 0.55


def _build_seed_data() -> list[SipriTransferRecord]:
    """Curated seed data based on publicly available SIPRI reports."""
    return [
        # ── India ──────────────────────────────────────────
        SipriTransferRecord(
            supplier="RUS", recipient="IND", year=2024,
            weapon_type="combat_aircraft", weapon_name="Su-30MKI",
            quantity=272, description="Su-30MKI multirole fighter, HAL license-built",
            tiv_value=14688.0,
        ),
        SipriTransferRecord(
            supplier="FRA", recipient="IND", year=2023,
            weapon_type="combat_aircraft", weapon_name="Rafale",
            quantity=36, description="Dassault Rafale EH/DH multirole fighter",
            tiv_value=3600.0,
        ),
        SipriTransferRecord(
            supplier="RUS", recipient="IND", year=2024,
            weapon_type="tank", weapon_name="T-90S Bhishma",
            quantity=1100, description="T-90S main battle tank, license-produced",
            tiv_value=3300.0,
        ),
        SipriTransferRecord(
            supplier="IND", recipient="IND", year=2024,
            weapon_type="aircraft_carrier", weapon_name="INS Vikrant (IAC-1)",
            quantity=1, description="Indigenous aircraft carrier, 45,000 tonnes",
            tiv_value=2000.0,
        ),
        SipriTransferRecord(
            supplier="IND", recipient="IND", year=2024,
            weapon_type="missile", weapon_name="BrahMos",
            quantity=200, description="BrahMos supersonic cruise missile, Mach 2.8",
            tiv_value=1400.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="IND", year=2023,
            weapon_type="transport_aircraft", weapon_name="C-17 Globemaster III",
            quantity=11, description="Strategic transport aircraft",
            tiv_value=2200.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="IND", year=2023,
            weapon_type="helicopter", weapon_name="AH-64E Apache",
            quantity=22, description="Attack helicopter",
            tiv_value=1320.0,
        ),

        # ── China ──────────────────────────────────────────
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="combat_aircraft", weapon_name="J-20 Mighty Dragon",
            quantity=200, description="5th-gen stealth fighter, indigenous",
            tiv_value=16000.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="destroyer", weapon_name="Type 055 Renhai",
            quantity=8, description="13,000-ton guided-missile destroyer",
            tiv_value=6400.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="missile", weapon_name="DF-41",
            quantity=40, description="ICBM, road-mobile, 12,000-15,000 km range, MIRV",
            tiv_value=4000.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="tank", weapon_name="Type 99A (ZTZ-99A)",
            quantity=600, description="3rd-gen main battle tank, 125mm gun",
            tiv_value=2400.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="combat_aircraft", weapon_name="J-16",
            quantity=300, description="Multirole strike fighter, based on Su-30",
            tiv_value=12000.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="CHN", year=2024,
            weapon_type="frigate", weapon_name="Type 054A Jiangkai-II",
            quantity=30, description="Multi-role frigate, 4,000 tonnes",
            tiv_value=4500.0,
        ),

        # ── Pakistan ───────────────────────────────────────
        SipriTransferRecord(
            supplier="CHN", recipient="PAK", year=2024,
            weapon_type="combat_aircraft", weapon_name="JF-17 Thunder",
            quantity=150, description="Lightweight multirole, PAC/CAC co-production",
            tiv_value=3000.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="PAK", year=2022,
            weapon_type="combat_aircraft", weapon_name="F-16C/D Fighting Falcon",
            quantity=76, description="Block 52+ multirole fighter",
            tiv_value=4560.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="PAK", year=2024,
            weapon_type="frigate", weapon_name="Type 054A/P",
            quantity=4, description="Multi-role frigate for Pakistan Navy",
            tiv_value=1200.0,
        ),
        SipriTransferRecord(
            supplier="CHN", recipient="PAK", year=2023,
            weapon_type="submarine", weapon_name="Type 039B (Hangor-class)",
            quantity=8, description="Yuan-class AIP submarine for Pakistan Navy",
            tiv_value=3200.0,
        ),

        # ── USA ────────────────────────────────────────────
        SipriTransferRecord(
            supplier="USA", recipient="USA", year=2024,
            weapon_type="combat_aircraft", weapon_name="F-35A Lightning II",
            quantity=450, description="5th-gen stealth multirole, Lockheed Martin",
            tiv_value=40500.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="USA", year=2024,
            weapon_type="combat_aircraft", weapon_name="F-22A Raptor",
            quantity=186, description="5th-gen air superiority fighter",
            tiv_value=27900.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="USA", year=2024,
            weapon_type="aircraft_carrier", weapon_name="Nimitz-class CVN",
            quantity=10, description="Nuclear supercarrier, 100,000 tonnes",
            tiv_value=45000.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="USA", year=2024,
            weapon_type="tank", weapon_name="M1A2 SEPv3 Abrams",
            quantity=2500, description="Main battle tank, 120mm smoothbore",
            tiv_value=12500.0,
        ),
        SipriTransferRecord(
            supplier="USA", recipient="USA", year=2024,
            weapon_type="destroyer", weapon_name="Arleigh Burke-class DDG",
            quantity=73, description="Guided-missile destroyer, Aegis combat system",
            tiv_value=14600.0,
        ),

        # ── Russia ─────────────────────────────────────────
        SipriTransferRecord(
            supplier="RUS", recipient="RUS", year=2024,
            weapon_type="combat_aircraft", weapon_name="Su-57 Felon",
            quantity=22, description="5th-gen stealth multirole fighter",
            tiv_value=2200.0,
        ),
        SipriTransferRecord(
            supplier="RUS", recipient="RUS", year=2024,
            weapon_type="tank", weapon_name="T-14 Armata",
            quantity=20, description="Next-gen MBT, Armata universal combat platform",
            tiv_value=600.0,
        ),
        SipriTransferRecord(
            supplier="RUS", recipient="RUS", year=2024,
            weapon_type="frigate", weapon_name="Admiral Gorshkov-class (Project 22350)",
            quantity=4, description="Guided-missile frigate, 5,400 tonnes",
            tiv_value=2400.0,
        ),
        SipriTransferRecord(
            supplier="RUS", recipient="RUS", year=2024,
            weapon_type="combat_aircraft", weapon_name="Su-35S Flanker-E",
            quantity=120, description="4++ gen air superiority/multirole",
            tiv_value=7200.0,
        ),
        SipriTransferRecord(
            supplier="RUS", recipient="RUS", year=2024,
            weapon_type="air_defense", weapon_name="S-400 Triumf",
            quantity=56, description="Long-range SAM system, battalion sets",
            tiv_value=11200.0,
        ),

        # ── United Kingdom ─────────────────────────────────
        SipriTransferRecord(
            supplier="USA", recipient="GBR", year=2024,
            weapon_type="combat_aircraft", weapon_name="F-35B Lightning II",
            quantity=48, description="STOVL variant for Queen Elizabeth-class carriers",
            tiv_value=5280.0,
        ),
        SipriTransferRecord(
            supplier="GBR", recipient="GBR", year=2024,
            weapon_type="aircraft_carrier", weapon_name="Queen Elizabeth-class CVF",
            quantity=2, description="65,000-tonne aircraft carrier",
            tiv_value=7000.0,
        ),
        SipriTransferRecord(
            supplier="GBR", recipient="GBR", year=2024,
            weapon_type="tank", weapon_name="Challenger 3",
            quantity=148, description="Main battle tank upgrade, 120mm smoothbore",
            tiv_value=1480.0,
        ),

        # ── France ─────────────────────────────────────────
        SipriTransferRecord(
            supplier="FRA", recipient="FRA", year=2024,
            weapon_type="combat_aircraft", weapon_name="Rafale F3-R",
            quantity=152, description="Omnirole fighter, Dassault Aviation",
            tiv_value=13680.0,
        ),
        SipriTransferRecord(
            supplier="FRA", recipient="FRA", year=2024,
            weapon_type="submarine", weapon_name="Suffren-class (Barracuda)",
            quantity=6, description="Nuclear attack submarine, 5,300 tonnes",
            tiv_value=7200.0,
        ),
        SipriTransferRecord(
            supplier="FRA", recipient="FRA", year=2024,
            weapon_type="tank", weapon_name="Leclerc",
            quantity=200, description="Main battle tank, 120mm CN120-26 gun",
            tiv_value=1800.0,
        ),

        # ── Israel ─────────────────────────────────────────
        SipriTransferRecord(
            supplier="USA", recipient="ISR", year=2024,
            weapon_type="combat_aircraft", weapon_name="F-35I Adir",
            quantity=50, description="F-35A variant with Israeli EW modifications",
            tiv_value=5500.0,
        ),
        SipriTransferRecord(
            supplier="ISR", recipient="ISR", year=2024,
            weapon_type="air_defense", weapon_name="Iron Dome",
            quantity=10, description="Short-range air defense system, C-RAM",
            tiv_value=500.0,
        ),
        SipriTransferRecord(
            supplier="ISR", recipient="ISR", year=2024,
            weapon_type="tank", weapon_name="Merkava Mk.4M",
            quantity=360, description="Main battle tank with Trophy APS",
            tiv_value=3240.0,
        ),
    ]
