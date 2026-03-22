import json
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.military import MilitaryInventory
from app.models.relationship import CountryRelationship


class WorldStateBuilder:
    def __init__(self, db: Session):
        self.db = db

    def build(self, scenario_config: dict) -> dict:
        """Build a complete world state snapshot from scenario config."""
        iso_codes = [c["iso_code"] for c in scenario_config["countries"]]

        actors = []
        for country_info in scenario_config["countries"]:
            iso = country_info["iso_code"]
            country = (
                self.db.query(Country)
                .filter(Country.iso_code == iso, Country.is_current == True)
                .first()
            )
            if not country:
                continue

            forces = self._get_military_for_country(country.id)
            actors.append({
                "country": {
                    "iso_code": country.iso_code,
                    "name": country.name,
                    "gdp_usd": country.gdp_usd,
                    "defense_budget_usd": country.defense_budget_usd,
                    "population": country.population,
                },
                "role": country_info.get("role", "neutral"),
                "forces": forces,
            })

        relationships = self._get_relationships(iso_codes)
        geography = self._enrich_geography(scenario_config.get("geographic_scope", {}))

        return {
            "as_of": datetime.now(timezone.utc).isoformat(),
            "actors": actors,
            "relationships": relationships,
            "geography": geography,
            "recent_context": f"Scenario triggered by: {scenario_config.get('trigger_event', 'Unknown')}",
        }

    def _get_military_for_country(self, country_id) -> list[dict]:
        items = (
            self.db.query(MilitaryInventory)
            .filter(MilitaryInventory.country_id == country_id, MilitaryInventory.is_current == True)
            .all()
        )
        return [
            {
                "domain": item.domain,
                "category": item.category,
                "equipment_name": item.equipment_name,
                "count": item.count,
                "quality_score": item.quality_score,
            }
            for item in items
        ]

    def _get_relationships(self, iso_codes: list[str]) -> list[dict]:
        countries = (
            self.db.query(Country)
            .filter(Country.iso_code.in_(iso_codes), Country.is_current == True)
            .all()
        )
        country_ids = [c.id for c in countries]
        iso_map = {c.id: c.iso_code for c in countries}

        rels = (
            self.db.query(CountryRelationship)
            .filter(
                CountryRelationship.country_a_id.in_(country_ids),
                CountryRelationship.country_b_id.in_(country_ids),
                CountryRelationship.is_current == True,
            )
            .all()
        )
        return [
            {
                "country_a": iso_map.get(r.country_a_id),
                "country_b": iso_map.get(r.country_b_id),
                "rel_type": r.rel_type,
                "hostility_score": r.hostility_score,
            }
            for r in rels
        ]

    def _enrich_geography(self, geographic_scope: dict) -> dict:
        """For MVP, geography is passed through from scenario config."""
        return geographic_scope
