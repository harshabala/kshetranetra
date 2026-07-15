import json
from pathlib import Path


PACK_PATH = Path(__file__).parents[1] / "app" / "seed" / "knowledge" / "ind-chn.json"


def test_ind_chn_pack_has_cited_confident_content_and_complete_ladder():
    pack = json.loads(PACK_PATH.read_text())

    assert len(pack["actors"]) >= 3
    assert len(pack["flashpoints"]) >= 2
    assert len(pack["triggers"]) >= 5
    assert len(pack["causal_rules"]) >= 3
    assert len(pack["escalation_overlay"]["rungs"]) == 16
    assert pack["sources"]

    source_ids = {source["id"] for source in pack["sources"]}
    for section in ("actors", "flashpoints", "triggers", "causal_rules", "objectives"):
        for item in pack[section]:
            assert item["confidence"] in {"high", "medium", "low"}
            assert set(item["source_ids"]) <= source_ids
            assert item["source_ids"]
