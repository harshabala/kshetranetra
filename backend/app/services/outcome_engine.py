"""Victory / defeat / stalemate / catastrophe evaluation for wargame sessions."""

from __future__ import annotations

from app.schemas.wargame import OutcomeType, Scene


def evaluate_forced_outcome(
    scene: Scene,
    *,
    cumulative_score: int,
    mad_detected: bool = False,
    max_turns: int = 20,
) -> tuple[OutcomeType | None, int, list[str]]:
    """
    Return (outcome, score_delta, decisive_factors) when mechanical end conditions hit.
    Does not override an outcome already set by the game master.
    """
    if scene.outcome is not None:
        return None, 0, []

    factors: list[str] = []

    if mad_detected or scene.escalation_level >= 10:
        factors.append("Strategic nuclear threshold crossed")
        if mad_detected:
            factors.append("Mutual assured destruction indicators")
        return "catastrophe", -25, factors

    if scene.escalation_level <= 2 and scene.turn >= 4:
        factors.append("Sustained de-escalation and crisis containment")
        return "victory", 15, factors

    if cumulative_score <= -30:
        factors.append("Political will collapsed under cumulative losses")
        return "defeat", -10, factors

    if cumulative_score >= 40:
        factors.append("Operational and diplomatic objectives achieved")
        return "victory", 10, factors

    if scene.turn >= max_turns:
        factors.append(f"Scenario horizon reached at turn {max_turns}")
        if cumulative_score > 5:
            return "stalemate", 0, factors
        if cumulative_score < -5:
            return "defeat", -5, factors
        return "stalemate", 0, factors

    return None, 0, []


def build_aar_summary(
    *,
    outcome: OutcomeType,
    cumulative_score: int,
    turn_count: int,
    decisive_factors: list[str],
    player_side: str,
    hidden_objective_label: str | None = None,
    hidden_objective_met: bool | None = None,
) -> str:
    headline = {
        "victory": f"{player_side} prevailed in the crisis.",
        "defeat": f"{player_side} failed to contain the conflict.",
        "stalemate": "Neither side achieved a decisive advantage.",
        "catastrophe": "The conflict crossed into civilization-scale catastrophe.",
    }.get(outcome, "The war has ended.")

    factors_text = (
        " Decisive factors: " + "; ".join(decisive_factors) + "."
        if decisive_factors
        else ""
    )
    hidden_text = ""
    if hidden_objective_label and hidden_objective_met is not None:
        status = "achieved" if hidden_objective_met else "not achieved"
        hidden_text = f" Hidden objective ({hidden_objective_label}): {status}."
    return (
        f"{headline} Final score {cumulative_score} after {turn_count} turns."
        f"{hidden_text}{factors_text}"
    )