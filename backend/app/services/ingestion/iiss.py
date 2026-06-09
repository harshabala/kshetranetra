"""IISS-style force structure adapter (curated approximations).

IMPORTANT — LICENSING: This module does NOT ship or redistribute IISS Military
Balance exports (commercial/copyrighted). Records in ``_build_seed_data()`` are
hand-authored approximations inspired by public summaries. Official IISS data
requires a commercial license and must not be committed to this repository.

Disabled by default (``enable_iiss_refresh=false``). See ``docs/DATA_SOURCES.md``.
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

# Maps equipment categories to military_inventory domains
BRANCH_DOMAIN_MAP: dict[str, str] = {
    "army": "army",
    "navy": "navy",
    "air_force": "air",
    "air": "air",
    "strategic_forces": "army",
    "marines": "navy",
    "coast_guard": "navy",
}


@dataclass(slots=True)
class IISSForceRecord:
    """Represents force structure data from an IISS Military Balance entry."""

    country_iso: str
    branch: str  # army, navy, air_force
    personnel_count: int
    equipment: dict[str, int] = field(default_factory=dict)  # type -> count
    defense_budget_usd: float | None = None  # billions USD
    year: int = 2024


def fetch_iiss_force_data(
    countries: list[str] | None = None,
) -> list[IISSForceRecord]:
    """Return curated seed data for major military powers.

    Data is based on publicly available IISS Military Balance summaries.
    For MVP this returns static seed data; a future version can parse
    structured IISS exports.

    Args:
        countries: ISO-3 codes to filter. None = all.

    Returns:
        List of IISSForceRecord dataclass instances.
    """
    records = _build_seed_data()

    if countries:
        upper = {c.upper() for c in countries}
        records = [r for r in records if r.country_iso in upper]

    logger.info("IISS seed: returning %d force records", len(records))
    return records


def persist_iiss_records(db: Session, records: list[IISSForceRecord]) -> int:
    """Map IISS force records to military_inventory with SCD Type 2 versioning.

    Each equipment type in a force record becomes a row in military_inventory.
    Personnel counts are stored as equipment_name="Active Personnel ({branch})".

    Returns:
        Number of records inserted or updated.
    """
    now = datetime.now(timezone.utc)
    changes = 0

    country_cache: dict[str, Country | None] = {}

    for rec in records:
        country = _get_country(db, rec.country_iso, country_cache)
        if country is None:
            logger.warning("Country not found for ISO %s, skipping", rec.country_iso)
            continue

        domain = BRANCH_DOMAIN_MAP.get(rec.branch, "army")

        # Update defense budget on the Country record if provided
        if rec.defense_budget_usd is not None and country.defense_budget_usd != rec.defense_budget_usd:
            country.defense_budget_usd = rec.defense_budget_usd

        # Personnel record
        personnel_name = f"Active Personnel ({rec.branch})"
        changes += _upsert_inventory(
            db, country.id, domain, "personnel", personnel_name,
            rec.personnel_count, "iiss", now,
        )

        # Equipment records
        for equip_type, count in rec.equipment.items():
            category = _normalize_category(equip_type)
            changes += _upsert_inventory(
                db, country.id, domain, category, equip_type,
                count, "iiss", now,
            )

    if changes:
        db.flush()

    record_pull(
        db,
        source="iiss",
        entity_type="military_inventory",
        records_updated=changes,
        status="success",
    )

    logger.info("IISS persist: %d records upserted", changes)
    return changes


def _upsert_inventory(
    db: Session,
    country_id,
    domain: str,
    category: str,
    equipment_name: str,
    count: int,
    source: str,
    now: datetime,
) -> int:
    """SCD Type 2 upsert for a single inventory row. Returns 1 if changed, 0 if skipped."""
    existing = (
        db.query(MilitaryInventory)
        .filter(
            MilitaryInventory.country_id == country_id,
            MilitaryInventory.equipment_name == equipment_name,
            MilitaryInventory.is_current.is_(True),
        )
        .first()
    )

    if existing:
        if existing.count == count:
            return 0
        # Close old record
        existing.valid_to = now
        existing.is_current = False

    new_row = MilitaryInventory(
        country_id=country_id,
        domain=domain,
        category=category,
        equipment_name=equipment_name,
        count=count,
        valid_from=now,
        valid_to=None,
        is_current=True,
        source=source,
    )
    db.add(new_row)
    return 1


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


def _normalize_category(equip_type: str) -> str:
    """Map an equipment type string to a standard category."""
    lower = equip_type.lower()
    if "tank" in lower or "mbt" in lower or "armour" in lower or "armor" in lower:
        return "tank"
    if "apc" in lower or "ifv" in lower or "vehicle" in lower:
        return "armoured_vehicle"
    if "artillery" in lower or "howitzer" in lower or "mlrs" in lower or "rocket" in lower:
        return "artillery"
    if "fighter" in lower or "aircraft" in lower or "jet" in lower:
        return "combat_aircraft"
    if "helicopter" in lower or "helo" in lower:
        return "helicopter"
    if "submarine" in lower:
        return "submarine"
    if "destroyer" in lower:
        return "destroyer"
    if "frigate" in lower or "corvette" in lower:
        return "frigate"
    if "carrier" in lower:
        return "aircraft_carrier"
    if "missile" in lower:
        return "missile"
    if "uav" in lower or "drone" in lower:
        return "uav"
    if "patrol" in lower:
        return "patrol_vessel"
    if "personnel" in lower:
        return "personnel"
    return "other"


def _build_seed_data() -> list[IISSForceRecord]:
    """Curated seed data based on publicly available IISS Military Balance summaries."""
    return [
        # ── India ──────────────────────────────────────────
        IISSForceRecord(
            country_iso="IND", branch="army", personnel_count=1_237_000,
            defense_budget_usd=75.0e9, year=2024,
            equipment={
                "T-90S Bhishma (MBT)": 1100,
                "T-72M1 Ajeya (MBT)": 1800,
                "Arjun Mk.1A (MBT)": 124,
                "BMP-2 Sarath (IFV)": 1500,
                "Dhanush 155mm (Artillery)": 114,
                "BrahMos (Cruise Missile)": 200,
                "Pinaka MLRS": 150,
            },
        ),
        IISSForceRecord(
            country_iso="IND", branch="navy", personnel_count=67_000,
            year=2024,
            equipment={
                "INS Vikrant (Aircraft Carrier)": 1,
                "INS Vikramaditya (Aircraft Carrier)": 1,
                "Kalvari-class (Submarine)": 6,
                "Shivalik-class (Frigate)": 3,
                "Kolkata-class (Destroyer)": 3,
                "Visakhapatnam-class (Destroyer)": 4,
            },
        ),
        IISSForceRecord(
            country_iso="IND", branch="air_force", personnel_count=140_000,
            year=2024,
            equipment={
                "Su-30MKI (Fighter)": 272,
                "Rafale (Fighter)": 36,
                "MiG-29UPG (Fighter)": 69,
                "Tejas Mk.1 (Fighter)": 40,
                "C-17 Globemaster III (Transport Aircraft)": 11,
                "AH-64E Apache (Attack Helicopter)": 22,
                "CH-47F Chinook (Heavy Helicopter)": 15,
                "S-400 Triumf (Air Defense)": 5,
            },
        ),

        # ── China ──────────────────────────────────────────
        IISSForceRecord(
            country_iso="CHN", branch="army", personnel_count=965_000,
            defense_budget_usd=292.0e9, year=2024,
            equipment={
                "Type 99A (ZTZ-99A) (MBT)": 600,
                "Type 96A/B (MBT)": 2500,
                "Type 15 (Light Tank)": 300,
                "ZBD-04A (IFV)": 1500,
                "PLZ-05 155mm (Artillery)": 400,
                "DF-41 (ICBM)": 40,
                "DF-26 (IRBM)": 80,
                "HQ-9B (Air Defense)": 200,
            },
        ),
        IISSForceRecord(
            country_iso="CHN", branch="navy", personnel_count=260_000,
            year=2024,
            equipment={
                "Liaoning (Aircraft Carrier)": 1,
                "Shandong (Aircraft Carrier)": 1,
                "Fujian (Aircraft Carrier)": 1,
                "Type 055 Renhai (Destroyer)": 8,
                "Type 052D Luyang-III (Destroyer)": 25,
                "Type 054A Jiangkai-II (Frigate)": 30,
                "Type 039A/B Yuan (Submarine)": 17,
                "Type 094 Jin SSBN": 6,
                "Type 095 (SSN)": 2,
            },
        ),
        IISSForceRecord(
            country_iso="CHN", branch="air_force", personnel_count=395_000,
            year=2024,
            equipment={
                "J-20 Mighty Dragon (Fighter)": 200,
                "J-16 (Fighter)": 300,
                "J-10C (Fighter)": 250,
                "J-11B (Fighter)": 150,
                "Y-20 (Transport Aircraft)": 50,
                "GJ-11 Sharp Sword (Stealth UAV)": 20,
                "KJ-500 (AEW&C)": 12,
            },
        ),

        # ── Pakistan ───────────────────────────────────────
        IISSForceRecord(
            country_iso="PAK", branch="army", personnel_count=560_000,
            defense_budget_usd=10.3e9, year=2024,
            equipment={
                "Al-Khalid (MBT)": 320,
                "T-80UD (MBT)": 320,
                "Type 85-IIAP (MBT)": 400,
                "M113 (APC)": 800,
                "Babur-3 (Cruise Missile)": 50,
                "Shaheen-III (MRBM)": 30,
            },
        ),
        IISSForceRecord(
            country_iso="PAK", branch="navy", personnel_count=30_000,
            year=2024,
            equipment={
                "Type 054A/P (Frigate)": 4,
                "F-22P Zulfiquar-class (Frigate)": 4,
                "Agosta-90B (Submarine)": 3,
                "Type 039B Hangor-class (Submarine)": 4,
                "Azmat-class (Fast Attack)": 3,
            },
        ),
        IISSForceRecord(
            country_iso="PAK", branch="air_force", personnel_count=70_000,
            year=2024,
            equipment={
                "JF-17 Thunder (Fighter)": 150,
                "F-16C/D Block 52+ (Fighter)": 76,
                "Mirage III/5 (Fighter)": 90,
                "ZDK-03 Karakoram Eagle (AEW&C)": 4,
                "CH-4 (UAV)": 12,
            },
        ),

        # ── USA ────────────────────────────────────────────
        IISSForceRecord(
            country_iso="USA", branch="army", personnel_count=485_000,
            defense_budget_usd=886.0e9, year=2024,
            equipment={
                "M1A2 SEPv3 Abrams (MBT)": 2500,
                "M2A3/A4 Bradley (IFV)": 4200,
                "Stryker (APC)": 4400,
                "M109A7 Paladin (Artillery)": 580,
                "M142 HIMARS (MLRS)": 500,
                "Patriot PAC-3 (Air Defense)": 60,
            },
        ),
        IISSForceRecord(
            country_iso="USA", branch="navy", personnel_count=347_000,
            year=2024,
            equipment={
                "Nimitz-class CVN (Aircraft Carrier)": 10,
                "Gerald R. Ford-class CVN (Aircraft Carrier)": 1,
                "Arleigh Burke-class DDG (Destroyer)": 73,
                "Ticonderoga-class CG (Cruiser)": 17,
                "Virginia-class SSN (Submarine)": 22,
                "Ohio-class SSBN (Submarine)": 14,
                "Wasp/America-class LHD (Amphibious)": 9,
            },
        ),
        IISSForceRecord(
            country_iso="USA", branch="air_force", personnel_count=328_000,
            year=2024,
            equipment={
                "F-35A Lightning II (Fighter)": 450,
                "F-22A Raptor (Fighter)": 186,
                "F-15E Strike Eagle (Fighter)": 218,
                "F-16C/D Fighting Falcon (Fighter)": 800,
                "B-2A Spirit (Bomber)": 20,
                "B-21 Raider (Bomber)": 6,
                "B-52H Stratofortress (Bomber)": 76,
                "C-17 Globemaster III (Transport Aircraft)": 222,
                "MQ-9A Reaper (UAV)": 300,
                "KC-46A Pegasus (Tanker)": 68,
            },
        ),

        # ── Russia ─────────────────────────────────────────
        IISSForceRecord(
            country_iso="RUS", branch="army", personnel_count=550_000,
            defense_budget_usd=109.0e9, year=2024,
            equipment={
                "T-14 Armata (MBT)": 20,
                "T-90M Proryv (MBT)": 350,
                "T-72B3M (MBT)": 2000,
                "BMP-3 (IFV)": 700,
                "2S35 Koalitsiya-SV (Artillery)": 12,
                "Iskander-M (SRBM)": 150,
                "S-400 Triumf (Air Defense)": 56,
                "9K720 Iskander (Tactical Missile)": 150,
            },
        ),
        IISSForceRecord(
            country_iso="RUS", branch="navy", personnel_count=150_000,
            year=2024,
            equipment={
                "Admiral Kuznetsov (Aircraft Carrier)": 1,
                "Admiral Gorshkov-class (Frigate)": 4,
                "Admiral Grigorovich-class (Frigate)": 3,
                "Yasen-M-class (SSN)": 4,
                "Borei-A-class SSBN": 4,
                "Kilo-class (Submarine)": 7,
                "Karakurt-class (Corvette)": 11,
            },
        ),
        IISSForceRecord(
            country_iso="RUS", branch="air_force", personnel_count=165_000,
            year=2024,
            equipment={
                "Su-57 Felon (Fighter)": 22,
                "Su-35S Flanker-E (Fighter)": 120,
                "Su-34 Fullback (Fighter-Bomber)": 130,
                "Su-30SM2 (Fighter)": 120,
                "MiG-31BM Foxhound (Interceptor)": 80,
                "Tu-160M2 Blackjack (Bomber)": 16,
                "Tu-95MS Bear (Bomber)": 40,
                "Il-76MD-90A (Transport Aircraft)": 30,
                "S-300V4 (Air Defense)": 100,
            },
        ),

        # ── United Kingdom ─────────────────────────────────
        IISSForceRecord(
            country_iso="GBR", branch="army", personnel_count=79_000,
            defense_budget_usd=68.5e9, year=2024,
            equipment={
                "Challenger 2/3 (MBT)": 227,
                "Warrior (IFV)": 380,
                "Ajax (Armoured Vehicle)": 60,
                "AS-90 (Artillery)": 89,
                "MLRS M270 (MLRS)": 35,
            },
        ),
        IISSForceRecord(
            country_iso="GBR", branch="navy", personnel_count=33_000,
            year=2024,
            equipment={
                "Queen Elizabeth-class (Aircraft Carrier)": 2,
                "Type 45 Daring-class (Destroyer)": 6,
                "Type 23 Duke-class (Frigate)": 11,
                "Astute-class (SSN)": 5,
                "Vanguard-class (SSBN)": 4,
            },
        ),
        IISSForceRecord(
            country_iso="GBR", branch="air_force", personnel_count=33_000,
            year=2024,
            equipment={
                "F-35B Lightning II (Fighter)": 33,
                "Typhoon FGR.4 (Fighter)": 137,
                "A400M Atlas (Transport Aircraft)": 22,
                "C-17 Globemaster III (Transport Aircraft)": 8,
                "MQ-9B Protector (UAV)": 16,
            },
        ),

        # ── France ─────────────────────────────────────────
        IISSForceRecord(
            country_iso="FRA", branch="army", personnel_count=119_000,
            defense_budget_usd=56.0e9, year=2024,
            equipment={
                "Leclerc (MBT)": 200,
                "VBCI (IFV)": 630,
                "Griffon (APC)": 900,
                "CAESAR 155mm (Artillery)": 109,
                "Jaguar (Armoured Vehicle)": 120,
            },
        ),
        IISSForceRecord(
            country_iso="FRA", branch="navy", personnel_count=36_000,
            year=2024,
            equipment={
                "Charles de Gaulle (Aircraft Carrier)": 1,
                "FREMM Aquitaine-class (Frigate)": 8,
                "Suffren-class Barracuda (SSN)": 3,
                "Le Triomphant-class (SSBN)": 4,
                "Horizon-class (Destroyer)": 2,
            },
        ),
        IISSForceRecord(
            country_iso="FRA", branch="air_force", personnel_count=40_000,
            year=2024,
            equipment={
                "Rafale F3-R (Fighter)": 152,
                "Mirage 2000-5/D (Fighter)": 80,
                "A400M Atlas (Transport Aircraft)": 18,
                "Reaper MQ-9 (UAV)": 14,
                "E-3F Sentry (AEW&C)": 4,
            },
        ),

        # ── Israel ─────────────────────────────────────────
        IISSForceRecord(
            country_iso="ISR", branch="army", personnel_count=126_000,
            defense_budget_usd=24.4e9, year=2024,
            equipment={
                "Merkava Mk.4M (MBT)": 360,
                "Merkava Mk.3 (MBT)": 400,
                "Namer (Heavy IFV)": 200,
                "Iron Dome (Air Defense)": 10,
                "David's Sling (Air Defense)": 5,
                "Arrow-3 (Missile Defense)": 4,
            },
        ),
        IISSForceRecord(
            country_iso="ISR", branch="navy", personnel_count=9_500,
            year=2024,
            equipment={
                "Dolphin-class AIP (Submarine)": 5,
                "Sa'ar 6 Magen-class (Corvette)": 4,
                "Sa'ar 5 (Corvette)": 3,
            },
        ),
        IISSForceRecord(
            country_iso="ISR", branch="air_force", personnel_count=34_000,
            year=2024,
            equipment={
                "F-35I Adir (Fighter)": 50,
                "F-15I Ra'am (Fighter)": 25,
                "F-16I Sufa (Fighter)": 100,
                "F-16C/D Barak (Fighter)": 75,
                "Hermes 900 (UAV)": 50,
                "Heron TP (UAV)": 12,
            },
        ),
    ]
