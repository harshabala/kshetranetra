from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scenario import Scenario
from app.models.template import ScenarioTemplate
from app.schemas.scenario import ScenarioResponse
from app.schemas.template import TemplateCreate, TemplateResponse

router = APIRouter(tags=["templates"])

# ── Builtin seed templates ─────────────────────────────────────────────

BUILTIN_TEMPLATES = [
    {
        "name": "India vs China Border Escalation",
        "description": "Simulate a military escalation between India and China along the Line of Actual Control in Ladakh, with air and ground force deployments on both sides.",
        "prompt_text": "Simulate a military escalation between India and China along the Line of Actual Control in Ladakh. China mobilizes the Western Theater Command with armored and mechanized brigades pushing toward Depsang Plains. India responds with mountain division deployments, Rafale fighter sorties, and naval positioning in the Indian Ocean.",
        "time_resolution": "day",
        "tags": ["asia", "land", "two-front"],
    },
    {
        "name": "NATO vs Russia Baltic Theater",
        "description": "A conventional escalation scenario where Russian strikes on NATO logistics in Poland trigger Article 5, leading to full Baltic theater mobilization.",
        "prompt_text": "Simulate a NATO-Russia escalation originating from the Ukraine conflict. Russian cruise missile strikes on NATO logistics hubs in Poland trigger Article 5 collective defense. Baltic states mobilize, NATO deploys rapid reaction forces, and Russia reinforces Kaliningrad with Iskander batteries and naval assets in the Baltic Sea.",
        "time_resolution": "day",
        "tags": ["europe", "nato", "conventional"],
    },
    {
        "name": "South China Sea Naval Confrontation",
        "description": "A maritime standoff in the South China Sea involving China, the Philippines, and US carrier strike groups near the Spratly Islands.",
        "prompt_text": "Simulate a South China Sea standoff where China enforces territorial claims around the Spratly Islands with a naval exclusion zone. The Philippines invokes its mutual defense treaty with the United States. US deploys two carrier strike groups while ASEAN naval patrols attempt de-escalation. China responds with anti-ship missile deployments on artificial islands.",
        "time_resolution": "day",
        "tags": ["asia", "naval", "maritime"],
    },
    {
        "name": "Middle East Coalition Conflict",
        "description": "A multi-party air and ground conflict in the Middle East involving Iran, Israel, and Gulf state coalitions with proxy force dynamics.",
        "prompt_text": "Simulate a Middle East conflict where Iran-backed proxy forces launch coordinated attacks on Israeli and Saudi positions. Israel conducts precision air strikes on Iranian nuclear facilities. A Gulf state coalition forms with US air support. Iran retaliates with ballistic missiles targeting Gulf oil infrastructure and naval chokepoints in the Strait of Hormuz.",
        "time_resolution": "day",
        "tags": ["middle-east", "multi-party", "air"],
    },
    {
        "name": "Taiwan Strait Crisis",
        "description": "A high-stakes amphibious invasion scenario in the Taiwan Strait with PLA naval and air operations against Taiwanese and US defenses.",
        "prompt_text": "Simulate a Taiwan Strait crisis where China initiates a naval blockade of Taiwan followed by amphibious assault preparations. PLA launches massive air and missile campaign to suppress Taiwanese air defenses. The US deploys carrier groups from Japan and Guam. Taiwan activates reserve forces and anti-ship missile batteries along the western coast.",
        "time_resolution": "day",
        "tags": ["asia", "amphibious", "high-stakes"],
    },
]


def seed_builtin_templates(db: Session) -> None:
    """Insert builtin templates if they do not already exist."""
    existing = db.query(ScenarioTemplate.name).filter(ScenarioTemplate.is_builtin.is_(True)).all()
    existing_names = {row[0] for row in existing}

    for tmpl_data in BUILTIN_TEMPLATES:
        if tmpl_data["name"] not in existing_names:
            tmpl = ScenarioTemplate(is_builtin=True, **tmpl_data)
            db.add(tmpl)

    db.commit()


# ── Endpoints ──────────────────────────────────────────────────────────


@router.get("/templates", response_model=list[TemplateResponse])
def list_templates(tag: str | None = None, db: Session = Depends(get_db)):
    query = db.query(ScenarioTemplate)
    if tag:
        # JSONB contains for PostgreSQL; for SQLite tests we fall back to cast/like
        query = query.filter(ScenarioTemplate.tags.op("@>")(f'["{tag}"]'))
    return query.order_by(ScenarioTemplate.use_count.desc(), ScenarioTemplate.created_at.desc()).all()


@router.get("/templates/{template_id}", response_model=TemplateResponse)
def get_template(template_id: UUID, db: Session = Depends(get_db)):
    tmpl = db.get(ScenarioTemplate, template_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    return tmpl


@router.post("/templates", response_model=TemplateResponse, status_code=201)
def create_template(body: TemplateCreate, db: Session = Depends(get_db)):
    tmpl = ScenarioTemplate(
        name=body.name,
        description=body.description,
        prompt_text=body.prompt_text,
        time_resolution=body.time_resolution,
        tags=body.tags,
    )
    db.add(tmpl)
    db.commit()
    db.refresh(tmpl)
    return tmpl


@router.post("/templates/{template_id}/use", response_model=ScenarioResponse)
def use_template(template_id: UUID, db: Session = Depends(get_db)):
    tmpl = db.get(ScenarioTemplate, template_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    # Increment use count
    tmpl.use_count = (tmpl.use_count or 0) + 1

    # Create a new scenario from the template
    scenario = Scenario(
        prompt_text=tmpl.prompt_text,
        time_resolution=tmpl.time_resolution,
        status="enriching",
    )
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario


@router.delete("/templates/{template_id}", status_code=204)
def delete_template(template_id: UUID, db: Session = Depends(get_db)):
    tmpl = db.get(ScenarioTemplate, template_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    if tmpl.is_builtin:
        raise HTTPException(status_code=403, detail="Cannot delete builtin template")
    db.delete(tmpl)
    db.commit()
