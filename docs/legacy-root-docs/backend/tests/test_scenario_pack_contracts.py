"""Contract coverage for versioned, curated scenario packs."""

from sqlalchemy import inspect

from app.models.game_session import GameSession
from app.models.knowledge import CausalRule, KnowledgeEdge, KnowledgeEntity, ScenarioLadderState, ScenarioPack, ScenarioTrigger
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


def test_knowledge_models_persist_sourced_pack_records(db):
    pack = ScenarioPack(slug="india-china-2026", version=1, title="India-China 2026", source="curated", metadata_json={"permitted_domains": ["land", "air", "diplomacy"]})
    db.add(pack)
    db.flush()
    india = KnowledgeEntity(pack_id=pack.id, stable_key="actor:ind", entity_type="actor", name="India", citation_keys=["source-1"])
    china = KnowledgeEntity(pack_id=pack.id, stable_key="actor:chn", entity_type="actor", name="China", citation_keys=["source-1"])
    db.add_all([india, china])
    db.flush()
    db.add_all([
        KnowledgeEdge(pack_id=pack.id, source_entity_id=india.id, target_entity_id=china.id, relation_type="border_dispute", dyad_key="CHN:IND", citation_keys=["source-1"]),
        CausalRule(pack_id=pack.id, stable_key="rule:patrol-response", rule_type="escalation", dyad_key="CHN:IND", definition={"when": "patrol_contact", "then": "mobilize"}, citation_keys=["source-1"]),
        ScenarioTrigger(pack_id=pack.id, stable_key="trigger:patrol-contact", title="Patrol contact", summary="A disputed patrol route produces injuries.", citation_keys=["source-1"]),
        ScenarioLadderState(pack_id=pack.id, rung=4, label="Limited military signaling", description="Both sides have mobilized local forces.", citation_keys=["source-1"]),
    ])
    db.commit()
    assert db.query(KnowledgeEdge).filter_by(pack_id=pack.id, dyad_key="CHN:IND").count() == 1
    assert db.query(CausalRule).filter_by(pack_id=pack.id, dyad_key="CHN:IND").count() == 1
    assert db.query(ScenarioTrigger).filter_by(pack_id=pack.id).one().title == "Patrol contact"
    assert db.query(ScenarioLadderState).filter_by(pack_id=pack.id, rung=4).one().label


def test_session_and_knowledge_indexes_support_pack_and_dyad_retrieval():
    assert {"scenario_pack_slug", "scenario_pack_version"} <= {column.name for column in inspect(GameSession).columns}
    indexes = {index.name for table in (ScenarioPack, KnowledgeEntity, KnowledgeEdge, CausalRule) for index in table.__table__.indexes}
    assert {"ix_scenario_packs_slug_version", "ix_knowledge_edges_pack_dyad", "ix_causal_rules_pack_dyad"} <= indexes
