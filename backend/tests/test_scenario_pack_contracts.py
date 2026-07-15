"""Contract coverage for versioned, curated scenario packs."""

import pytest
from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError

from app.models.game_session import GameSession
import app.models
from app.models.knowledge import CausalRule, KnowledgeEdge, KnowledgeEntity, ScenarioLadderState, ScenarioPack, ScenarioPackSource, ScenarioTrigger
from app.services.scenario_pack_provenance import ScenarioPackProvenanceError
from app.schemas.wargame import Scene, ScenarioPackRef
from tests.test_wargame import MOCK_SCENE_TURN_1


def test_scenario_pack_ref_is_versioned_and_stable():
    ref = ScenarioPackRef(slug="india-china-2026", version=2)
    assert ref.slug == "india-china-2026"
    assert ref.version == 2


def test_scene_v1_fixture_accepts_optional_v2_pack_fields():
    legacy_scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    v2_scene = Scene.model_validate({**MOCK_SCENE_TURN_1, "scenario_pack": {"slug": "india-china-2026", "version": 1}, "trigger": {"id": "tawang-patrol-contact", "title": "Patrol contact", "summary": "A disputed patrol route produces injuries.", "citations": [{"key": "source-1", "confidence": "high"}]}, "ladder_state": {"rung": 4, "label": "Limited military signaling", "description": "Both sides have mobilized local forces.", "citations": [{"key": "source-1", "confidence": "high"}]}})
    assert legacy_scene.scenario_pack is None
    assert v2_scene.scenario_pack == ScenarioPackRef(slug="india-china-2026", version=1)
    assert v2_scene.trigger is not None
    assert v2_scene.ladder_state is not None


def test_scene_v2_accepts_the_full_sixteen_rung_ladder():
    scene = Scene.model_validate({**MOCK_SCENE_TURN_1, "escalation_level": 16})
    assert scene.escalation_level == 16


def test_knowledge_models_persist_sourced_pack_records(db):
    pack = ScenarioPack(slug="india-china-2026", version=1, title="India-China 2026", source="curated", metadata_json={"permitted_domains": ["land", "air", "diplomacy"]})
    db.add(pack)
    db.flush()
    source = ScenarioPackSource(pack_id=pack.id, stable_key="source-1", title="Scenario source")
    db.add(source)
    db.flush()
    india = KnowledgeEntity(pack_id=pack.id, stable_key="actor:ind", entity_type="actor", name="India", citation_keys=["source-1"], sources=[source])
    china = KnowledgeEntity(pack_id=pack.id, stable_key="actor:chn", entity_type="actor", name="China", citation_keys=["source-1"], sources=[source])
    db.add_all([india, china])
    db.flush()
    db.add_all([
        KnowledgeEdge(pack_id=pack.id, source_entity_id=india.id, target_entity_id=china.id, relation_type="border_dispute", dyad_key="CHN:IND", citation_keys=["source-1"], sources=[source]),
        CausalRule(pack_id=pack.id, stable_key="rule:patrol-response", rule_type="escalation", dyad_key="CHN:IND", definition={"when": "patrol_contact", "then": "mobilize"}, citation_keys=["source-1"], sources=[source]),
        ScenarioTrigger(pack_id=pack.id, stable_key="trigger:patrol-contact", title="Patrol contact", summary="A disputed patrol route produces injuries.", citation_keys=["source-1"], sources=[source]),
        ScenarioLadderState(pack_id=pack.id, rung=4, label="Limited military signaling", description="Both sides have mobilized local forces.", citation_keys=["source-1"], sources=[source]),
    ])
    db.commit()
    assert db.query(KnowledgeEdge).filter_by(pack_id=pack.id, dyad_key="CHN:IND").count() == 1
    assert db.query(CausalRule).filter_by(pack_id=pack.id, dyad_key="CHN:IND").count() == 1
    assert db.query(ScenarioTrigger).filter_by(pack_id=pack.id).one().title == "Patrol contact"
    assert db.query(ScenarioLadderState).filter_by(pack_id=pack.id, rung=4).one().label


def test_session_and_knowledge_indexes_support_pack_and_dyad_retrieval():
    assert {"scenario_pack_slug", "scenario_pack_version"} <= {column.name for column in inspect(GameSession).columns}
    assert any(
        constraint.referred_table.name == "scenario_packs"
        and constraint.column_keys == ["scenario_pack_slug", "scenario_pack_version"]
        for constraint in GameSession.__table__.foreign_key_constraints
    )
    indexes = {index.name for table in (ScenarioPack, KnowledgeEntity, KnowledgeEdge, CausalRule) for index in table.__table__.indexes}
    assert {"ix_scenario_packs_slug_version", "ix_knowledge_edges_pack_dyad", "ix_causal_rules_pack_dyad"} <= indexes


def test_models_registry_includes_knowledge_and_provenance_models():
    assert "ScenarioPack" in app.models.__all__
    assert "ScenarioPackSource" in app.models.__all__


def test_knowledge_records_support_multiple_resolvable_pack_sources(db):
    pack = ScenarioPack(slug="provenance-test", version=1, title="Provenance test", source="curated")
    db.add(pack)
    db.flush()
    source_one = ScenarioPackSource(pack_id=pack.id, stable_key="doctrine-1", title="Doctrine", url="https://example.test/doctrine")
    source_two = ScenarioPackSource(pack_id=pack.id, stable_key="report-1", title="Report", url="https://example.test/report")
    db.add_all([source_one, source_two])
    db.flush()
    entity = KnowledgeEntity(
        pack_id=pack.id,
        stable_key="actor:test",
        entity_type="actor",
        name="Test",
        citation_keys=["doctrine-1", "report-1"],
        sources=[source_one, source_two],
    )
    db.add(entity)
    db.flush()
    db.commit()
    assert {source.stable_key for source in entity.sources} == {"doctrine-1", "report-1"}


def test_pack_source_key_must_be_unique_within_its_pack(db):
    pack = ScenarioPack(slug="source-key-test", version=1, title="Source key test", source="curated")
    db.add(pack)
    db.flush()
    db.add_all([
        ScenarioPackSource(pack_id=pack.id, stable_key="duplicate", title="One"),
        ScenarioPackSource(pack_id=pack.id, stable_key="duplicate", title="Two"),
    ])
    with pytest.raises(IntegrityError):
        db.flush()


def test_persisting_knowledge_without_a_linked_pack_source_is_rejected(db):
    pack = ScenarioPack(slug="missing-provenance", version=1, title="Missing provenance", source="curated")
    db.add(pack)
    db.flush()
    db.add(KnowledgeEntity(
        pack_id=pack.id,
        stable_key="actor:unsupported",
        entity_type="actor",
        name="Unsupported actor",
        citation_keys=["unresolvable"],
    ))

    with pytest.raises(ScenarioPackProvenanceError, match="at least one linked pack source"):
        db.flush()


def test_persisting_knowledge_with_a_cross_pack_source_is_rejected(db):
    first_pack = ScenarioPack(slug="first-pack", version=1, title="First pack", source="curated")
    second_pack = ScenarioPack(slug="second-pack", version=1, title="Second pack", source="curated")
    db.add_all([first_pack, second_pack])
    db.flush()
    foreign_source = ScenarioPackSource(pack_id=second_pack.id, stable_key="foreign-source", title="Foreign source")
    db.add(foreign_source)
    db.flush()
    entity = KnowledgeEntity(
        pack_id=first_pack.id,
        stable_key="actor:cross-pack",
        entity_type="actor",
        name="Cross-pack actor",
        citation_keys=["foreign-source"],
        sources=[foreign_source],
    )
    db.add(entity)

    with pytest.raises(ScenarioPackProvenanceError, match="same scenario pack"):
        db.flush()


@pytest.mark.parametrize("foreign_endpoint", ["source_entity_id", "target_entity_id"])
def test_persisting_edge_with_a_cross_pack_entity_is_rejected(db, foreign_endpoint):
    first_pack = ScenarioPack(slug="edge-first-pack", version=1, title="Edge first pack", source="curated")
    second_pack = ScenarioPack(slug="edge-second-pack", version=1, title="Edge second pack", source="curated")
    db.add_all([first_pack, second_pack])
    db.flush()
    source = ScenarioPackSource(pack_id=first_pack.id, stable_key="edge-source", title="Edge source")
    db.add(source)
    db.flush()
    first_entity = KnowledgeEntity(
        pack_id=first_pack.id,
        stable_key="actor:first",
        entity_type="actor",
        name="First pack actor",
        citation_keys=["edge-source"],
        sources=[source],
    )
    foreign_entity = KnowledgeEntity(
        pack_id=second_pack.id,
        stable_key="actor:foreign",
        entity_type="actor",
        name="Foreign pack actor",
        citation_keys=["foreign-source"],
    )
    foreign_source = ScenarioPackSource(pack_id=second_pack.id, stable_key="foreign-source", title="Foreign source")
    foreign_entity.sources = [foreign_source]
    db.add_all([foreign_source, first_entity, foreign_entity])
    db.flush()
    endpoint_ids = {
        "source_entity_id": first_entity.id,
        "target_entity_id": first_entity.id,
    }
    endpoint_ids[foreign_endpoint] = foreign_entity.id
    db.add(KnowledgeEdge(
        pack_id=first_pack.id,
        **endpoint_ids,
        relation_type="invalid-cross-pack-edge",
        citation_keys=["edge-source"],
        sources=[source],
    ))

    with pytest.raises(ScenarioPackProvenanceError, match="same scenario pack"):
        db.flush()


def test_persisting_knowledge_with_an_unlinked_citation_key_is_rejected(db):
    pack = ScenarioPack(slug="citation-validation", version=1, title="Citation validation", source="curated")
    db.add(pack)
    db.flush()
    source = ScenarioPackSource(pack_id=pack.id, stable_key="resolvable-source", title="Resolvable source")
    db.add(source)
    db.flush()
    db.add(KnowledgeEntity(
        pack_id=pack.id,
        stable_key="actor:bad-citation",
        entity_type="actor",
        name="Bad citation actor",
        citation_keys=["arbitrary-key"],
        sources=[source],
    ))

    with pytest.raises(ScenarioPackProvenanceError, match="unlinked or unknown citation keys"):
        db.flush()
