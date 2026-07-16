from app.models.knowledge import CausalRule, KnowledgeEntity, ScenarioPack, ScenarioPackSource
import json

import pytest


def _pack_with_sourced_knowledge(db):
    pack = ScenarioPack(
        slug="retrieval-pack", version=1, title="Retrieval Pack", status="published",
        source="test", metadata_json={},
    )
    db.add(pack)
    db.flush()
    source = ScenarioPackSource(pack_id=pack.id, stable_key="doctrine-1", title="Doctrine One")
    db.add(source)
    india = KnowledgeEntity(
        pack_id=pack.id, stable_key="IND", entity_type="actor", name="India",
        attributes={"summary": "Indian posture."}, citation_keys=["doctrine-1"],
        confidence="high", sources=[source],
    )
    china = KnowledgeEntity(
        pack_id=pack.id, stable_key="CHN", entity_type="actor", name="China",
        attributes={"summary": "Chinese posture."}, citation_keys=["doctrine-1"],
        confidence="medium", sources=[source],
    )
    flashpoint = KnowledgeEntity(
        pack_id=pack.id, stable_key="ladakh", entity_type="flashpoint", name="Eastern Ladakh",
        attributes={"summary": "A contested high-altitude theater."}, citation_keys=["doctrine-1"],
        confidence="high", sources=[source],
    )
    rule = CausalRule(
        pack_id=pack.id, stable_key="verify", rule_type="causal", dyad_key="CHN:IND",
        definition={"when": "attribution is uncertain", "then": "verify before responding"},
        citation_keys=["doctrine-1"], confidence="high", sources=[source],
    )
    db.add_all([india, china, flashpoint, rule])
    db.commit()
    return pack


def test_dyad_retrieval_is_stable_cited_and_token_bounded(db):
    from app.services.knowledge_retriever import retrieve_pack_knowledge

    pack = _pack_with_sourced_knowledge(db)
    first = retrieve_pack_knowledge(db, {"slug": pack.slug, "version": pack.version}, ["CHN", "IND"], token_budget=35)
    second = retrieve_pack_knowledge(db, {"slug": pack.slug, "version": pack.version}, ["IND", "CHN"], token_budget=35)

    assert first.text == second.text
    assert first.token_count <= 35
    assert "[doctrine-1 | high]" in first.text
    assert "verify before responding" in first.text


def test_wargame_context_appends_optional_pack_knowledge_without_changing_legacy_context(db):
    from app.services.wargame_context import build_wargame_context

    pack = _pack_with_sourced_knowledge(db)
    legacy = build_wargame_context(db, ["IND", "CHN"], max_chars=2_000)
    curated = build_wargame_context(
        db, ["IND", "CHN"], max_chars=2_000,
        scenario_pack={"slug": pack.slug, "version": pack.version},
    )

    assert "CURATED SCENARIO KNOWLEDGE" not in legacy
    assert "CURATED SCENARIO KNOWLEDGE" in curated
    assert "[doctrine-1 | high]" in curated


def test_pack_loader_rejects_missing_provenance_before_persisting(db, tmp_path):
    from app.services.scenario_pack_loader import ScenarioPackLoader

    payload = {
        "id": "invalid-pack", "version": 1, "sources": [], "triggers": [],
        "constraints": {}, "escalation_overlay": {},
    }
    path = tmp_path / "invalid.json"
    path.write_text(json.dumps(payload))

    with pytest.raises(ValueError, match="cited sources"):
        ScenarioPackLoader(db).load_file(path)
    assert db.query(ScenarioPack).filter_by(slug="invalid-pack").count() == 0


def test_pack_registry_lists_only_current_published_packs(db):
    from app.services.scenario_pack_loader import ScenarioPackRegistry

    current = ScenarioPack(slug="active", version=2, title="Active", status="published", source="test", metadata_json={}, is_current=True)
    retired = ScenarioPack(slug="active", version=1, title="Retired", status="published", source="test", metadata_json={}, is_current=False)
    draft = ScenarioPack(slug="draft", version=1, title="Draft", status="draft", source="test", metadata_json={}, is_current=True)
    db.add_all([current, retired, draft])
    db.commit()

    assert [(pack.slug, pack.version) for pack in ScenarioPackRegistry(db).published()] == [("active", 2)]
