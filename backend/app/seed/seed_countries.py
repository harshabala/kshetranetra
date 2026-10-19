import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.military import MilitaryInventory


def seed_countries(db: Session):
    """Load seed data into countries and military_inventory tables."""
    data_path = Path(__file__).parent / "data" / "countries.json"
    countries = json.loads(data_path.read_text())

    for c in countries:
        existing = db.query(Country).filter(Country.iso_code == c["iso_code"], Country.is_current.is_(True)).first()
        if existing:
            continue

        country = Country(
            name=c["name"],
            iso_code=c["iso_code"],
            region=c["region"],
            gdp_usd=c["gdp_usd"],
            defense_budget_usd=c["defense_budget_usd"],
            political_alignment=c["political_alignment"],
            population=c["population"],
            source="seed_data",
        )
        db.add(country)
        db.flush()

        for m in c.get("military", []):
            inv = MilitaryInventory(
                country_id=country.id,
                domain=m["domain"],
                category=m["category"],
                equipment_name=m["equipment_name"],
                count=m["count"],
                quality_score=m.get("quality_score"),
                source="seed_data",
            )
            db.add(inv)

    db.commit()
