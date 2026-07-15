"""Load seed JSON files into database tables on first boot."""
import json
import os
import re
import uuid
import logging
from datetime import datetime, timezone
from copy import deepcopy
from pathlib import Path
from sqlalchemy.orm import Session

from app.models import (
    Alliance, ActiveConflict, CountryForceProfile, Equipment, IntelligenceAgency, MilitaryBase,
    MilitaryExercise, NuclearArsenal, Sanction, SupplyChainNode,
    Treaty, Weapon,
)
from app.models.knowledge import (
    CausalRule,
    KnowledgeEntity,
    ScenarioLadderState,
    ScenarioPack,
    ScenarioPackSource,
    ScenarioTrigger,
)
from app.services.scenario_pack_runtime import validate_pack_metadata

logger = logging.getLogger(__name__)
SEED_DIR = Path(__file__).parent
KNOWLEDGE_SEED_DIR = SEED_DIR / "knowledge"


def _load_json(filename: str) -> list:
    filepath = SEED_DIR / filename
    if not filepath.exists():
        logger.warning("Seed file not found: %s", filepath)
        return []
    with open(filepath) as f:
        data = json.load(f)
    return data if isinstance(data, list) else [data]


def _table_empty(db: Session, model) -> bool:
    return db.query(model).first() is None


def _scenario_pack_version(value: object) -> int:
    """Normalize a pack's major version into the runtime's integer contract."""
    if isinstance(value, int) and value > 0:
        return value
    if isinstance(value, str):
        match = re.fullmatch(r"([1-9][0-9]*)(?:\.[0-9]+){0,2}", value.strip())
        if match:
            return int(match.group(1))
    raise ValueError("Scenario-pack version must be a positive integer or semantic version")


def _citation_sources(source_ids: object, source_by_key: dict[str, ScenarioPackSource]) -> list[ScenarioPackSource]:
    if not isinstance(source_ids, list) or not source_ids:
        raise ValueError("Curated scenario-pack artifacts require cited source_ids")
    unknown = set(source_ids) - set(source_by_key)
    if unknown:
        raise ValueError(f"Curated scenario-pack artifact cites unknown sources: {sorted(unknown)}")
    return [source_by_key[key] for key in source_ids]


def seed_scenario_pack_file(db: Session, path: Path) -> int:
    """Import one generic curated pack file once, including its cited artifacts.

    Pack identity is the data file's optional ``slug`` (or ``id``) and major
    version.  This intentionally contains no scenario-specific branches, so a
    new validated JSON pack can be published by placing it in ``knowledge/``.
    """
    payload = json.loads(path.read_text(encoding="utf-8"))
    slug = payload.get("slug", payload.get("id"))
    if not isinstance(slug, str) or not slug.strip():
        raise ValueError(f"Scenario-pack {path} requires a non-empty id or slug")
    version = _scenario_pack_version(payload.get("version"))
    normalized_slug = slug.strip()
    if db.query(ScenarioPack).filter_by(slug=normalized_slug, version=version).one_or_none():
        return 0

    sources = payload.get("sources")
    overlay = deepcopy(payload.get("escalation_overlay"))
    if not isinstance(sources, list) or not isinstance(overlay, dict):
        raise ValueError(f"Scenario-pack {slug} requires sources and escalation_overlay")
    source_ids = [source.get("id") for source in sources if isinstance(source, dict)]
    if len(source_ids) != len(sources) or len(set(source_ids)) != len(source_ids) or not all(source_ids):
        raise ValueError(f"Scenario-pack {slug} requires unique source ids")

    # Rung citations inherit the pack bibliography only when an authored rung
    # has no narrower citation. This gives every persisted ladder state a
    # resolvable provenance link without introducing pack-specific rules.
    for rung in overlay.get("rungs", []):
        if isinstance(rung, dict) and not rung.get("source_ids"):
            rung["source_ids"] = list(source_ids)
    metadata = {
        key: deepcopy(value)
        for key, value in payload.items()
        if key not in {"id", "slug", "version", "title", "sources", "escalation_overlay"}
    }
    metadata.update({"sources": deepcopy(sources), "escalation_overlay": overlay})
    validate_pack_metadata(metadata)

    pack = ScenarioPack(
        slug=normalized_slug,
        version=version,
        title=str(payload.get("title") or slug),
        status="published",
        source="seed",
        metadata_json=metadata,
        is_current=True,
    )
    # Retire previous versions in the same transaction as publishing this one.
    # The partial unique index makes a concurrent second "current" impossible.
    now = datetime.now(timezone.utc)
    db.query(ScenarioPack).filter(
        ScenarioPack.slug == normalized_slug, ScenarioPack.is_current.is_(True),
    ).update({ScenarioPack.is_current: False, ScenarioPack.valid_to: now}, synchronize_session=False)
    db.add(pack)
    db.flush()
    source_by_key: dict[str, ScenarioPackSource] = {}
    for source in sources:
        source_row = ScenarioPackSource(
            pack_id=pack.id,
            stable_key=source["id"],
            title=str(source.get("title") or source["id"]),
            url=source.get("url"),
            publisher=source.get("publisher"),
            metadata_json={key: deepcopy(value) for key, value in source.items() if key not in {"id", "title", "url", "publisher"}},
        )
        db.add(source_row)
        source_by_key[source["id"]] = source_row
    db.flush()

    for section, entity_type in (("actors", "actor"), ("flashpoints", "flashpoint"), ("objectives", "objective")):
        for item in payload.get(section, []):
            citations = list(item["source_ids"])
            db.add(KnowledgeEntity(
                pack_id=pack.id,
                stable_key=item["id"],
                entity_type=entity_type,
                name=str(item.get("name") or item.get("summary") or item["id"]),
                attributes=deepcopy(item),
                citation_keys=citations,
                confidence=item.get("confidence", "medium"),
                sources=_citation_sources(citations, source_by_key),
            ))
    for item in payload.get("triggers", []):
        citations = list(item["source_ids"])
        db.add(ScenarioTrigger(
            pack_id=pack.id,
            stable_key=item["id"],
            title=str(item.get("title") or item["id"]),
            summary=str(item.get("summary") or ""),
            definition=deepcopy(item),
            citation_keys=citations,
            confidence=item.get("confidence", "medium"),
            sources=_citation_sources(citations, source_by_key),
        ))
    for item in payload.get("causal_rules", []):
        citations = list(item["source_ids"])
        db.add(CausalRule(
            pack_id=pack.id,
            stable_key=item["id"],
            rule_type="causal",
            definition=deepcopy(item),
            citation_keys=citations,
            confidence=item.get("confidence", "medium"),
            sources=_citation_sources(citations, source_by_key),
        ))
    for rung in overlay["rungs"]:
        citations = list(rung["source_ids"])
        db.add(ScenarioLadderState(
            pack_id=pack.id,
            rung=rung["level"],
            label=str(rung.get("id") or rung["level"]),
            description=", ".join(rung.get("signals", [])),
            allowed_domains=list(rung.get("allowed_domains", metadata["constraints"]["permitted_domains"])),
            citation_keys=citations,
            confidence="medium",
            sources=_citation_sources(citations, source_by_key),
        ))
    db.commit()
    return 1


def seed_scenario_packs(db: Session) -> int:
    """Publish every generic curated knowledge pack found in the seed directory."""
    if not KNOWLEDGE_SEED_DIR.exists():
        return 0
    count = 0
    for path in sorted(KNOWLEDGE_SEED_DIR.glob("*.json")):
        count += seed_scenario_pack_file(db, path)
    return count


def seed_alliances(db: Session) -> int:
    if not _table_empty(db, Alliance):
        return 0
    items = _load_json("alliances.json")
    count = 0
    for item in items:
        db.add(Alliance(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            acronym=item.get("acronym"),
            alliance_type=item.get("type", "military"),
            founded_year=item.get("founded"),
            member_countries=item.get("members", []),
            headquarters=item.get("headquarters"),
            description=item.get("description"),
            status=item.get("status", "active"),
        ))
        count += 1
    db.commit()
    return count


def seed_military_bases(db: Session) -> int:
    if not _table_empty(db, MilitaryBase):
        return 0
    items = _load_json("military_bases_global.json")
    count = 0
    for item in items:
        db.add(MilitaryBase(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            country_iso=item.get("country_code", item.get("country", item.get("country_iso", "UNK"))),
            base_type=item.get("base_type", item.get("type", "unknown")),
            branch=item.get("branch", "joint"),
            lat=float(item.get("lat", item.get("latitude", 0))),
            lng=float(item.get("lng", item.get("longitude", 0))),
            status=item.get("status", "active"),
            capacity=item.get("capacity") or item.get("aircraft_capacity"),
            description=item.get("strategic_role", item.get("description")),
            metadata_json=item,
        ))
        count += 1
    db.commit()
    return count


def seed_weapons(db: Session) -> int:
    if not _table_empty(db, Weapon):
        return 0
    items = _load_json("weapons_database.json") + _load_json("missiles_database.json")
    count = 0
    for item in items:
        db.add(Weapon(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            weapon_type=item.get("type", item.get("weapon_type", "unknown")),
            category=item.get("category", "unknown"),
            country_iso=item.get("country", item.get("country_iso", "UNK")),
            range_km=item.get("range_km"),
            payload_kg=item.get("payload_kg"),
            speed_mach=item.get("speed_mach"),
            guidance=item.get("guidance"),
            warhead_type=item.get("warhead_type"),
            status=item.get("status", "operational"),
            quantity=item.get("quantity"),
            year_inducted=item.get("year_inducted"),
            description=item.get("description"),
            specs=item.get("specs"),
        ))
        count += 1
    db.commit()
    return count


def seed_treaties(db: Session) -> int:
    if not _table_empty(db, Treaty):
        return 0
    items = _load_json("global_treaties.json")
    count = 0
    for item in items:
        db.add(Treaty(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            treaty_type=item.get("type", item.get("treaty_type", "unknown")),
            signatory_countries=(
                _sigs if isinstance(_sigs := item.get("signatories", item.get("countries", [])), list) else []
            ),
            status=item.get("status", "active"),
            description=item.get("description"),
            key_provisions=item,
        ))
        count += 1
    db.commit()
    return count


def seed_force_profiles(db: Session) -> int:
    if not _table_empty(db, CountryForceProfile):
        return 0
    files = {
        "air": "air_forces.json",
        "naval": "naval_forces.json",
        "army": "army_forces.json",
    }
    count = 0
    for branch, filename in files.items():
        for item in _load_json(filename):
            code = item.get("country_code", item.get("country_iso", "UNK")).upper()
            db.add(
                CountryForceProfile(
                    id=uuid.uuid4(),
                    country_iso=code,
                    branch=branch,
                    payload=item,
                )
            )
            count += 1
    db.commit()
    return count


def seed_sanctions(db: Session) -> int:
    if not _table_empty(db, Sanction):
        return 0
    items = _load_json("sanctions_regimes.json")
    count = 0
    for item in items:
        target = item.get("target_country", "UNK")
        db.add(Sanction(
            id=uuid.uuid4(),
            name=f"Sanctions regime — {target}",
            sanction_type="regime",
            imposing_entity="multi",
            target_countries=[target],
            status=item.get("status", "active"),
            description=item.get("description"),
            impact_assessment=item,
        ))
        count += 1
    db.commit()
    return count


def seed_exercises(db: Session) -> int:
    if not _table_empty(db, MilitaryExercise):
        return 0
    items = _load_json("military_exercises.json")
    count = 0
    for item in items:
        db.add(MilitaryExercise(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            objectives=item,
            exercise_type=item.get("type", item.get("exercise_type", "joint")),
            participating_countries=item.get("participants", item.get("countries", [])),
            location=item.get("location"),
            lat=item.get("lat"),
            lng=item.get("lng"),
            personnel_count=item.get("personnel"),
            status=item.get("status", "completed"),
            description=item.get("description"),
        ))
        count += 1
    db.commit()
    return count


def seed_intel_agencies(db: Session) -> int:
    if not _table_empty(db, IntelligenceAgency):
        return 0
    items = _load_json("intelligence_agencies.json")
    count = 0
    for item in items:
        db.add(IntelligenceAgency(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            acronym=item.get("acronym"),
            country_iso=item.get("country", item.get("country_iso", "UNK")),
            agency_type=item.get("type", item.get("agency_type", "foreign")),
            focus_areas=item.get("focus_areas"),
            personnel_est=item.get("personnel"),
            budget_usd=item.get("budget_usd"),
            founded_year=item.get("founded"),
            description=item.get("description"),
        ))
        count += 1
    db.commit()
    return count


def seed_nuclear(db: Session) -> int:
    if not _table_empty(db, NuclearArsenal):
        return 0
    items = _load_json("nuclear_arsenals.json") + _load_json("nuclear_forces.json")
    count = 0
    for item in items:
        country_iso = item.get("country", item.get("country_iso", "UNK"))
        specs = item if item.get("total_warheads") is not None else None
        db.add(NuclearArsenal(
            id=uuid.uuid4(),
            country_iso=country_iso,
            warhead_type=item.get("warhead_type", item.get("type", "strategic")),
            delivery_system=item.get("delivery_system", item.get("platform_type", "ICBM")),
            platform_name=item.get("platform_name", item.get("name")),
            quantity=item.get("quantity", item.get("count", item.get("total_warheads", 0))),
            yield_kt=item.get("yield_kt"),
            range_km=item.get("range_km"),
            status=item.get("status", "deployed"),
            description=item.get("description") or item.get("doctrine"),
            specs=specs,
        ))
        count += 1
    db.commit()
    return count


def seed_conflicts(db: Session) -> int:
    if not _table_empty(db, ActiveConflict):
        return 0
    items = _load_json("conflicts_active_2025.json")
    count = 0
    for item in items:
        db.add(ActiveConflict(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            conflict_type=item.get("type", item.get("conflict_type", "civil_war")),
            region=item.get("region", "Unknown"),
            start_year=item.get("start_year", 2020),
            parties=item.get("parties", []),
            casualties_military=item.get("casualties_military", item.get("casualties_est", {}).get("military")),
            casualties_civilian=item.get("casualties_civilian", item.get("casualties_est", {}).get("civilian")),
            displaced=item.get("displaced"),
            territory_affected_km2=item.get("territory_affected_km2"),
            intensity=item.get("intensity", "medium"),
            lat=item.get("lat"),
            lng=item.get("lng"),
            international_involvement=item.get("international_involvement", []),
            description=item.get("description"),
        ))
        count += 1
    db.commit()
    return count


def _equipment_country_map() -> dict[str, str]:
    """Map equipment names to country ISO codes from equipment_specs section headers."""
    from app.seed.equipment_specs import EQUIPMENT_DATABASE

    source = SEED_DIR / "equipment_specs.py"
    current_country: str | None = None
    mapping: dict[str, str] = {}
    if source.exists():
        for line in source.read_text(encoding="utf-8").splitlines():
            section = re.search(r"#\s+[A-Z\s]+\(([A-Z]{3})\)", line)
            if section:
                current_country = section.group(1)
            name_match = re.search(r'^    "([^"]+)":\s*\{', line)
            if name_match and current_country:
                mapping[name_match.group(1)] = current_country

    for name in EQUIPMENT_DATABASE:
        mapping.setdefault(name, "")
    return {name: iso for name, iso in mapping.items() if iso}


def _normalize_branch(branch: str) -> str:
    if branch == "air_force":
        return "air"
    return branch


def flatten_seed_equipment() -> list[dict]:
    """Flatten equipment_specs entries by country and branch for API fallback."""
    from app.seed.equipment_specs import EQUIPMENT_DATABASE

    country_map = _equipment_country_map()
    records: list[dict] = []
    for name, data in EQUIPMENT_DATABASE.items():
        iso = country_map.get(name)
        if not iso:
            continue
        branch = _normalize_branch(data.get("branch", "army"))
        records.append(
            {
                "id": None,
                "country_iso": iso,
                "branch": branch,
                "category": data.get("category", "unknown"),
                "name": name,
                "quantity": None,
                "specs": data,
                "status": (data.get("status") or "active").lower(),
            }
        )
    return records


def seed_equipment(db: Session) -> int:
    """Upsert equipment rows from equipment_specs (skip existing country_iso+name)."""
    from app.seed.equipment_specs import EQUIPMENT_DATABASE

    country_map = _equipment_country_map()
    existing = {
        (row.country_iso.upper(), row.name)
        for row in db.query(Equipment).all()
    }
    count = 0
    for name, data in EQUIPMENT_DATABASE.items():
        iso = country_map.get(name)
        if not iso:
            continue
        key = (iso.upper(), name)
        if key in existing:
            continue
        db.add(
            Equipment(
                id=uuid.uuid4(),
                country_iso=iso.upper(),
                branch=_normalize_branch(data.get("branch", "army")),
                category=data.get("category", "unknown"),
                name=name,
                quantity=None,
                specs=data,
                status=(data.get("status") or "active").lower(),
            )
        )
        existing.add(key)
        count += 1
    db.commit()
    return count


def seed_supply_chains(db: Session) -> int:
    if not _table_empty(db, SupplyChainNode):
        return 0
    items = _load_json("supply_chains.json") + _load_json("maritime_chokepoints.json")
    count = 0
    for item in items:
        db.add(SupplyChainNode(
            id=uuid.uuid4(),
            name=item.get("name", "Unknown"),
            node_type=item.get("type", item.get("node_type", "hub")),
            country_iso=item.get("country", item.get("country_iso")),
            lat=float(item.get("lat", item.get("latitude", 0))),
            lng=float(item.get("lng", item.get("longitude", 0))),
            strategic_value=item.get("strategic_value", "medium"),
            throughput=item.get("throughput"),
            connected_routes=item.get("connected_routes"),
            status=item.get("status", "operational"),
            description=item.get("description"),
        ))
        count += 1
    db.commit()
    return count


def seed_all(db: Session) -> dict[str, int]:
    """Run all seed loaders. Returns counts of inserted records."""
    results = {}
    seeders = [
        ("alliances", seed_alliances),
        ("military_bases", seed_military_bases),
        ("weapons", seed_weapons),
        ("treaties", seed_treaties),
        ("sanctions", seed_sanctions),
        ("exercises", seed_exercises),
        ("intel_agencies", seed_intel_agencies),
        ("nuclear", seed_nuclear),
        ("conflicts", seed_conflicts),
        ("supply_chains", seed_supply_chains),
        ("force_profiles", seed_force_profiles),
        ("equipment", seed_equipment),
        ("scenario_packs", seed_scenario_packs),
    ]
    for name, fn in seeders:
        try:
            count = fn(db)
            results[name] = count
            if count > 0:
                logger.info("Seeded %d %s records", count, name)
        except Exception:
            logger.exception("Failed to seed %s", name)
            db.rollback()
            results[name] = -1
    return results
