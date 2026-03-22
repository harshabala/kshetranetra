from app.models import Country, MilitaryInventory, Scenario


def test_create_country(db):
    country = Country(name="India", iso_code="IND", region="South Asia", population=1_440_000_000)
    db.add(country)
    db.flush()
    assert country.id is not None
    assert country.is_current is True
    assert country.valid_to is None


def test_create_military_inventory(db):
    country = Country(name="India", iso_code="IND")
    db.add(country)
    db.flush()

    tank = MilitaryInventory(
        country_id=country.id,
        domain="army",
        category="tank",
        equipment_name="T-90 Bhishma",
        count=1200,
        quality_score=7.2,
        source="manual",
    )
    db.add(tank)
    db.flush()
    assert tank.id is not None
    assert tank.is_current is True


def test_create_scenario(db):
    scenario = Scenario(prompt_text="India vs China border escalation", time_resolution="day")
    db.add(scenario)
    db.flush()
    assert scenario.status == "draft"
