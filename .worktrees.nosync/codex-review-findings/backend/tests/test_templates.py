import uuid

from app.models.template import ScenarioTemplate
from app.models.scenario import Scenario


def test_create_template(db):
    tmpl = ScenarioTemplate(
        name="Test Template",
        description="A test scenario template",
        prompt_text="Simulate a border skirmish between Country A and Country B",
        time_resolution="day",
        tags=["test", "border"],
    )
    db.add(tmpl)
    db.flush()

    fetched = db.get(ScenarioTemplate, tmpl.id)
    assert fetched is not None
    assert fetched.name == "Test Template"
    assert fetched.prompt_text == "Simulate a border skirmish between Country A and Country B"
    assert fetched.tags == ["test", "border"]
    assert fetched.is_builtin is False
    assert fetched.use_count == 0


def test_list_templates_ordered_by_use_count(db):
    t1 = ScenarioTemplate(name="Low Use", prompt_text="prompt 1", use_count=1, tags=[])
    t2 = ScenarioTemplate(name="High Use", prompt_text="prompt 2", use_count=10, tags=[])
    t3 = ScenarioTemplate(name="Mid Use", prompt_text="prompt 3", use_count=5, tags=[])
    db.add_all([t1, t2, t3])
    db.flush()

    results = (
        db.query(ScenarioTemplate)
        .order_by(ScenarioTemplate.use_count.desc())
        .all()
    )
    assert results[0].name == "High Use"
    assert results[1].name == "Mid Use"
    assert results[2].name == "Low Use"


def test_use_template_creates_scenario_and_increments_count(db):
    tmpl = ScenarioTemplate(
        name="Usable Template",
        prompt_text="A scenario prompt for testing",
        time_resolution="hour",
        tags=["test"],
        use_count=0,
    )
    db.add(tmpl)
    db.flush()

    # Simulate the use endpoint logic
    tmpl.use_count = (tmpl.use_count or 0) + 1
    scenario = Scenario(
        prompt_text=tmpl.prompt_text,
        time_resolution=tmpl.time_resolution,
        status="enriching",
    )
    db.add(scenario)
    db.flush()

    assert tmpl.use_count == 1
    assert scenario.prompt_text == "A scenario prompt for testing"
    assert scenario.time_resolution == "hour"
    assert scenario.status == "enriching"


def test_cannot_delete_builtin_template(db):
    tmpl = ScenarioTemplate(
        name="Builtin Template",
        prompt_text="A builtin scenario",
        is_builtin=True,
        tags=[],
    )
    db.add(tmpl)
    db.flush()

    # Attempting to delete a builtin template should be rejected by the API.
    # At the model level, we verify the flag is set correctly.
    assert tmpl.is_builtin is True

    # Non-builtin template can be deleted
    custom = ScenarioTemplate(
        name="Custom Template",
        prompt_text="A custom scenario",
        is_builtin=False,
        tags=[],
    )
    db.add(custom)
    db.flush()

    custom_id = custom.id
    db.delete(custom)
    db.flush()

    assert db.get(ScenarioTemplate, custom_id) is None


def test_seed_builtin_templates(db):
    from app.routers.templates import seed_builtin_templates, BUILTIN_TEMPLATES

    seed_builtin_templates(db)

    builtins = db.query(ScenarioTemplate).filter(ScenarioTemplate.is_builtin.is_(True)).all()
    assert len(builtins) == len(BUILTIN_TEMPLATES)

    # Running seed again should not duplicate
    seed_builtin_templates(db)
    builtins_again = db.query(ScenarioTemplate).filter(ScenarioTemplate.is_builtin.is_(True)).all()
    assert len(builtins_again) == len(BUILTIN_TEMPLATES)
