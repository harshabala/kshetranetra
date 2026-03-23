import builtins

def analyze_scenario_difficulty(world_state: dict) -> dict:
    factors = []
    score = 0
    
    actors = world_state.get("actors", [])
    actor_count = len(actors)
    
    # 1. Number of countries
    if actor_count > 4:
        score += 3
        factors.append({"name": "Multi-Polar Theater", "score": 3, "explanation": f"High complexity due to {actor_count} actors."})
    elif actor_count > 2:
        score += 2
        factors.append({"name": "Regional Entanglement", "score": 2, "explanation": f"Moderate complexity with {actor_count} actors."})
    else:
        score += 1
        factors.append({"name": "Bilateral Conflict", "score": 1, "explanation": "Direct 1v1 engagement."})

    # 2. Nuclear Powers
    nuclear_iso = {"USA", "RUS", "CHN", "FRA", "GBR", "IND", "PAK", "ISR"}
    nuclear_count = sum(1 for a in actors if a.get("country", {}).get("iso_code") in nuclear_iso)
    
    if nuclear_count >= 2:
        score += 4
        factors.append({"name": "Nuclear Brinkmanship", "score": 4, "explanation": f"Extreme escalation risk with {nuclear_count} nuclear-armed states."})
    elif nuclear_count == 1:
        score += 2
        factors.append({"name": "Asymmetric Nuclear Threat", "score": 2, "explanation": "One nuclear-armed state involved."})
        
    # 3. Force Scale
    total_forces = sum(len(a.get("forces", [])) for a in actors)
    if total_forces > 50:
        score += 2
        factors.append({"name": "Massive Mobilization", "score": 2, "explanation": "Large-scale conventional war parameters."})
    elif total_forces < 10:
        factors.append({"name": "Limited Skirmish", "score": 0, "explanation": "Highly localized engagement forces."})

    # Bound overall score between 1 and 10
    overall = max(1, min(10, score))
    
    return {
        "overall": overall,
        "factors": factors
    }
