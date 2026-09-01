"""Authoring safeguards for draft and published curated scenario packs."""

from copy import deepcopy

import pytest

from app.models.knowledge import ScenarioPack
from app.seed.seed_loader import seed_scenario_packs
from app.services.scenario_pack_runtime import ScenarioPackError, validate_pack_metadata
from tests.test_wargame import _create_ready_scenario


def test_public_catalog_exposes_curated_confidence_and_freshness_but_not_drafts(client_db, db):
    seed_scenario_packs(db)
    published = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    db.add(
        ScenarioPack(
            slug="draft-only", version=1, title="Unpublished Draft", status="draft",
            source="test", metadata_json=deepcopy(published.metadata_json), is_current=True,
        )
    )
    db.commit()

    response = client_db.get("/api/wargame/presets")

    assert response.status_code == 200
    items = {item["id"]: item for item in response.json()["presets"]}
    assert "draft-only" not in items
    curated = items["ind-chn"]
    assert curated["curation"]["pack_version"] == 1
    assert curated["curation"]["confidence"] == "medium"
    assert curated["curation"]["freshness"]


def test_curated_start_rejects_side_not_authorized_by_launch_contract(client_db, db, auth_user):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    metadata = deepcopy(pack.metadata_json)
    metadata["launch"]["sides"] = ["IND"]
    pack.metadata_json = metadata
    db.commit()

    response = client_db.post(
        "/api/wargame/start", json={"preset_id": "ind-chn", "player_side": "CHN"},
        headers=auth_user["headers"],
    )

    assert response.status_code == 400
    assert "authorized" in response.json()["detail"].lower()


def test_curated_scenario_id_start_rejects_side_not_authorized_by_launch_contract(client_db, db, auth_user):
    """Curated constraints apply after resolving a saved scenario, not only presets."""
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    metadata = deepcopy(pack.metadata_json)
    metadata["launch"]["sides"] = ["IND"]
    pack.metadata_json = metadata
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    snapshot = dict(scenario.world_state_snapshot)
    config = dict(snapshot["_scenario_config"])
    config["scenario_pack"] = {"slug": "ind-chn", "version": 1}
    snapshot["_scenario_config"] = config
    scenario.world_state_snapshot = snapshot
    db.commit()

    response = client_db.post(
        "/api/wargame/start", json={"scenario_id": str(scenario.id), "player_side": "PAK"},
        headers=auth_user["headers"],
    )

    assert response.status_code == 400
    assert "authorized" in response.json()["detail"].lower()


def test_curated_start_rejects_requested_capability_outside_pack_domains(client_db, db, auth_user):
    seed_scenario_packs(db)

    response = client_db.post(
        "/api/wargame/start",
        json={"preset_id": "ind-chn", "player_side": "IND", "requested_capability": "naval"},
        headers=auth_user["headers"],
    )

    assert response.status_code == 400
    assert "capability" in response.json()["detail"].lower()


def test_admin_can_validate_and_preview_draft_but_player_cannot(client_db, db, auth_headers, admin_headers):
    seed_scenario_packs(db)
    published = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    db.add(
        ScenarioPack(
            slug="draft-preview", version=1, title="Draft Preview", status="draft",
            source="test", metadata_json=deepcopy(published.metadata_json), is_current=True,
        )
    )
    db.commit()

    forbidden = client_db.get("/api/admin/scenario-packs/draft-preview/1/preview", headers=auth_headers)
    validation = client_db.get("/api/admin/scenario-packs/draft-preview/1/validate", headers=admin_headers)
    preview = client_db.get("/api/admin/scenario-packs/draft-preview/1/preview", headers=admin_headers)

    assert forbidden.status_code == 403
    assert validation.status_code == 200
    assert validation.json()["valid"] is True
    assert preview.status_code == 200
    assert preview.json()["id"] == "draft-preview"
    assert preview.json()["status"] == "draft"
    assert preview.json()["triggers"]


def test_admin_validation_reports_invalid_source_confidence(client_db, db, admin_headers):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    metadata = deepcopy(pack.metadata_json)
    metadata["sources"][0]["confidence"] = "unverified"
    db.add(ScenarioPack(
        slug="invalid-preview", version=1, title="Invalid Preview", status="draft",
        source="test", metadata_json=metadata, is_current=True,
    ))
    db.commit()

    response = client_db.get("/api/admin/scenario-packs/invalid-preview/1/validate", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["valid"] is False
    assert "confidence" in response.json()["errors"][0].lower()


def test_admin_validation_rejects_duplicate_or_empty_source_ids(client_db, db, admin_headers):
    seed_scenario_packs(db)
    published = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()

    for suffix, source_id in (("duplicate", "mea-lac-2020"), ("empty", "")):
        metadata = deepcopy(published.metadata_json)
        metadata["sources"][1]["id"] = source_id
        db.add(ScenarioPack(
            slug=f"invalid-source-{suffix}", version=1, title="Invalid source", status="draft",
            source="test", metadata_json=metadata, is_current=True,
        ))
    db.commit()

    for slug in ("invalid-source-duplicate", "invalid-source-empty"):
        response = client_db.get(f"/api/admin/scenario-packs/{slug}/1/validate", headers=admin_headers)
        assert response.status_code == 200
        assert response.json()["valid"] is False
        assert "non-empty, unique" in response.json()["errors"][0]


def test_admin_validation_and_runtime_reject_duplicate_trigger_ids(client_db, db, admin_headers):
    seed_scenario_packs(db)
    published = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    metadata = deepcopy(published.metadata_json)
    metadata["triggers"][1]["id"] = metadata["triggers"][0]["id"]
    db.add(ScenarioPack(
        slug="invalid-trigger-duplicate", version=1, title="Invalid trigger", status="draft",
        source="test", metadata_json=metadata, is_current=True,
    ))
    db.commit()

    response = client_db.get("/api/admin/scenario-packs/invalid-trigger-duplicate/1/validate", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["valid"] is False
    assert "non-empty, unique" in response.json()["errors"][0]

    try:
        validate_pack_metadata(metadata)
    except ScenarioPackError as exc:
        assert "non-empty, unique" in str(exc)
    else:
        raise AssertionError("runtime validation accepted duplicate trigger ids")


def test_admin_validation_accepts_legacy_sources_without_confidence(client_db, db, admin_headers):
    """Missing legacy confidence is normalized to medium; invalid labels are still rejected."""
    seed_scenario_packs(db)
    published = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    metadata = deepcopy(published.metadata_json)
    metadata["sources"][0].pop("confidence")
    db.add(ScenarioPack(
        slug="legacy-confidence", version=1, title="Legacy confidence", status="draft",
        source="test", metadata_json=metadata, is_current=True,
    ))
    db.commit()

    response = client_db.get("/api/admin/scenario-packs/legacy-confidence/1/validate", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["valid"] is True
    preview = client_db.get("/api/admin/scenario-packs/legacy-confidence/1/preview", headers=admin_headers)
    assert preview.json()["curation"]["confidence"] == "medium"


def test_pack_rejects_learning_check_with_unknown_correct_answer():
    metadata = {
        "sources": [{"id": "source-1", "confidence": "high"}],
        "triggers": [{"id": "trigger-1", "source_ids": ["source-1"]}],
        "escalation_overlay": {
            "rungs": [{"level": 1, "allowed_domains": ["diplomacy"]}],
            "legal_transitions": {"1": [1]},
        },
        "constraints": {
            "permitted_domains": ["diplomacy"],
            "capability_limits": [],
        },
        "learning_check": {
            "question": "Which action reduced escalation?",
            "answers": [
                {"id": "restraint", "label": "Open a hotline", "feedback": "Correct."},
                {"id": "threat", "label": "Issue a threat", "feedback": "This increases uncertainty."},
            ],
            "correct_answer_id": "missing",
            "takeaway": "Communication can interrupt misperception.",
        },
    }
    with pytest.raises(ScenarioPackError, match="correct_answer_id"):
        validate_pack_metadata(metadata)
