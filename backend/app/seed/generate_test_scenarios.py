import json
import uuid
from datetime import datetime, timedelta, timezone
import random
import os

def gen_id():
    return str(uuid.uuid4())

def offset_latlng(lat, lng, max_offset=0.5):
    return {
        "lat": round(lat + random.uniform(-max_offset, max_offset), 4),
        "lng": round(lng + random.uniform(-max_offset, max_offset), 4)
    }

def generate_scenarios():
    configs = [
        {
            "title": "India-China Border Escalation in Ladakh",
            "region": "Himalayas",
            "days": 15, "event_count": 12,
            "belligerents": ["IND", "CHN"],
            "base_lat": 34.1525, "base_lng": 78.1122,
            "forces_a": "XIV Corps (IND) T-90S", "forces_b": "XMD (CHN) Type 15",
            "desc": "A rapid escalation across the LAC following infrastructure disputes near Depsang Plains."
        },
        {
            "title": "Taiwan Strait Naval Blockade",
            "region": "Western Pacific",
            "days": 10, "event_count": 15,
            "belligerents": ["CHN", "USA", "TWN"],
            "base_lat": 24.5, "base_lng": 119.5,
            "forces_a": "PLAN Eastern Fleet (Type 052D)", "forces_b": "US 7th Fleet CSG (CVN-78)",
            "desc": "PLAN initiates an unprecedented quarantine around Taiwan following a tense political election."
        },
        {
            "title": "NATO-Russia Confrontation in the Baltic",
            "region": "Eastern Europe",
            "days": 12, "event_count": 10,
            "belligerents": ["RUS", "NATO", "LVA", "EST"],
            "base_lat": 57.0, "base_lng": 25.0,
            "forces_a": "1st Guards Tank Army (T-90M)", "forces_b": "NATO eFP Battlegroup (Leclerc, CV90)",
            "desc": "Russian paramilitaries initiate a hybrid incursion backed by heavy armor massing near Narva."
        },
        {
            "title": "India-Pakistan Two-Front War",
            "region": "Kashmir/Punjab",
            "days": 15, "event_count": 14,
            "belligerents": ["IND", "PAK"],
            "base_lat": 31.5, "base_lng": 74.3,
            "forces_a": "Indian Strike Corps (Arjun Mk.1A)", "forces_b": "Pakistan I Corps (Al-Khalid)",
            "desc": "A major terrorist attack triggers Indian Cold Start operations, leading to massive conventional exchanges."
        },
        {
            "title": "South China Sea Multi-Party Naval Standoff",
            "region": "South China Sea",
            "days": 8, "event_count": 11,
            "belligerents": ["CHN", "PHL", "USA", "VNM"],
            "base_lat": 10.5, "base_lng": 114.5,
            "forces_a": "CCG Cutters & PLAN Frigates", "forces_b": "US Navy LCS & Philippine Navy Cutters",
            "desc": "Escalation at Second Thomas Shoal results in a multi-national naval standoff including live fire."
        }
    ]

    base_time = datetime.now(timezone.utc).replace(tzinfo=None)
    output_scenarios = []

    for conf in configs:
        scenario_id = gen_id()
        runs = []
        
        # 2 runs per scenario (One historical, one alternative)
        for r_idx in range(2):
            run_id = gen_id()
            events = []
            chats = []
            layers = []
            annotations = []
            
            run_start_time = base_time - timedelta(days=30)
            
            # Generate events
            event_days = sorted(random.sample(range(1, conf["days"] + 1), min(conf["days"], conf["event_count"])))
            
            for eday in event_days:
                event_time = run_start_time + timedelta(days=eday)
                severity = random.randint(1, 5)
                atype = random.choice(["KINETIC", "DIPLOMATIC", "CYBER", "C4ISR"])
                
                # Chat discussion 
                chats.append({
                    "id": gen_id(),
                    "run_id": run_id,
                    "role": "user",
                    "content": f"Assess the implications of the Day {eday} {atype} escalation.",
                    "timestamp": (event_time - timedelta(minutes=5)).isoformat()
                })
                chats.append({
                    "id": gen_id(),
                    "run_id": run_id,
                    "role": "assistant",
                    "content": f"Intelligence indicates {conf['forces_a']} and {conf['forces_b']} are maneuvering. Escalation risk is High based on severity {severity}.",
                    "timestamp": event_time.isoformat()
                })

                # Force Positions (Map Layers)
                pos_a = offset_latlng(conf["base_lat"], conf["base_lng"], 1.5)
                pos_b = offset_latlng(conf["base_lat"], conf["base_lng"], 1.5)
                
                layers.append({
                    "id": gen_id(),
                    "run_id": run_id,
                    "layer_type": "ForcePosition",
                    "geom": {"type": "Point", "coordinates": [pos_a["lng"], pos_a["lat"]]},
                    "properties": {"unit": conf["forces_a"], "timestamp": event_time.isoformat()}
                })
                layers.append({
                    "id": gen_id(),
                    "run_id": run_id,
                    "layer_type": "ForcePosition",
                    "geom": {"type": "Point", "coordinates": [pos_b["lng"], pos_b["lat"]]},
                    "properties": {"unit": conf["forces_b"], "timestamp": event_time.isoformat()}
                })

                # The event itself
                events.append({
                    "id": gen_id(),
                    "run_id": run_id,
                    "timestamp": event_time.isoformat(),
                    "action_type": atype,
                    "severity": severity,
                    "details": {
                        "narrative": f"Day {eday} update: {atype} engagement recorded near coordinates {pos_a['lat']},{pos_a['lng']}.",
                        "actors": conf["belligerents"]
                    }
                })

            annotations.append({
                "id": gen_id(),
                "scenario_id": scenario_id,
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [conf["base_lng"], conf["base_lat"]]},
                "properties": {"title": "Flashpoint Center", "type": "Hostile"}
            })

            runs.append({
                "id": run_id,
                "status": "COMPLETED",
                "events": events,
                "chats": chats,
                "map_layers": layers
            })
            
        output_scenarios.append({
            "id": scenario_id,
            "title": conf["title"],
            "description": conf["desc"],
            "region": conf["region"],
            "belligerents": conf["belligerents"],
            "created_at": base_time.isoformat(),
            "runs": runs,
            "annotations": annotations
        })

    out_path = os.path.join(os.path.dirname(__file__), "test_scenarios.json")
    with open(out_path, "w") as f:
        json.dump(output_scenarios, f, indent=2)
    print(f"Generated 5 comprehensive test scenarios into {out_path}")

if __name__ == "__main__":
    generate_scenarios()
