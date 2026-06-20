/**
 * Roll a dice with given number of sides (1-indexed result)
 */
export function rollDice(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Calculate attrition using simplified Lanchester's Law with terrain modifier.
 * Returns losses as percentage of forces committed.
 */
export function calculateAttrition(
  attackStrength: number,
  defenseStrength: number,
  terrain: string
): { attackerLosses: number; defenderLosses: number } {
  const terrainModifiers: Record<string, number> = {
    urban: 0.7,    // attacker disadvantage
    open: 1.2,     // attacker slight advantage
    plains: 1.2,
    mountain: 0.6, // strong defense bonus
    desert: 1.0,
    jungle: 0.65,
    arctic: 0.75,
    littoral: 0.9,
    naval: 1.0,
    archipelago: 0.8,
  };

  const mod = terrainModifiers[terrain.toLowerCase()] || 1.0;
  const ratio = (attackStrength * mod) / Math.max(defenseStrength, 1);

  // Simplified Lanchester: higher ratio = lower attacker losses, higher defender losses
  const attackerLossRate = Math.max(0.02, 0.15 / Math.max(ratio, 0.1));
  const defenderLossRate = Math.max(0.02, 0.10 * Math.min(ratio, 5));

  // Add randomness (±30%)
  const jitter = () => 0.7 + Math.random() * 0.6;

  return {
    attackerLosses: Math.round(attackStrength * attackerLossRate * jitter()),
    defenderLosses: Math.round(defenseStrength * defenderLossRate * jitter()),
  };
}

/**
 * Determine combat outcome from attack/defend rolls and modifiers.
 */
export function determineOutcome(
  attackRoll: number,
  defendRoll: number,
  modifiers: number
): 'decisive_victory' | 'tactical_victory' | 'stalemate' | 'tactical_defeat' | 'decisive_defeat' {
  const net = attackRoll + modifiers - defendRoll;
  if (net >= 6) return 'decisive_victory';
  if (net >= 3) return 'tactical_victory';
  if (net >= -2) return 'stalemate';
  if (net >= -5) return 'tactical_defeat';
  return 'decisive_defeat';
}

/**
 * Generate a contextual random event based on turn and phase.
 */
export function generateRandomEvent(
  turn: number,
  phase: string
): { type: string; description: string; impact: string } {
  const EVENTS: Record<string, Array<{ type: string; description: string; impact: string }>> = {
    early: [
      { type: 'INTEL', description: 'Forward reconnaissance reports enemy positions', impact: '+1 modifier to next attack' },
      { type: 'LOGISTICS', description: 'Supply convoy arrives ahead of schedule', impact: 'Full resupply — all units at 100% readiness' },
      { type: 'DIPLOMATIC', description: 'Allied nation offers intelligence sharing', impact: 'Improved situational awareness for 3 turns' },
      { type: 'MOVEMENT', description: 'Special forces infiltrate behind enemy lines', impact: 'Disruption bonus on next turn' },
      { type: 'INTEL', description: 'Signals intercept reveals enemy plan', impact: 'Enemy attack loses surprise bonus' },
    ],
    mid: [
      { type: 'ENGAGEMENT', description: 'Armored column encounters enemy mechanized forces', impact: 'Both sides take moderate casualties' },
      { type: 'LOGISTICS', description: 'Supply line interdicted by enemy air strikes', impact: 'Resupply delayed — combat effectiveness -15%' },
      { type: 'MOVEMENT', description: 'Flanking maneuver succeeds — enemy rear exposed', impact: '+2 modifier to next engagement' },
      { type: 'DIPLOMATIC', description: 'Ceasefire proposal received from mediator', impact: 'Option to negotiate or continue operations' },
      { type: 'ENGAGEMENT', description: 'Urban warfare: house-to-house fighting in key city', impact: 'High casualties both sides, slow advance' },
      { type: 'INTEL', description: 'Drone surveillance identifies enemy reserve positions', impact: 'Artillery targeting data available' },
    ],
    late: [
      { type: 'ENGAGEMENT', description: 'Decisive battle — main force engagement', impact: 'Outcome determines campaign trajectory' },
      { type: 'DIPLOMATIC', description: 'International pressure for ceasefire intensifies', impact: 'Must achieve objectives within 5 turns' },
      { type: 'LOGISTICS', description: 'Ammunition critically low — emergency resupply ordered', impact: 'Fire rate reduced 50% until resupply' },
      { type: 'MOVEMENT', description: 'Strategic withdrawal to consolidate gains', impact: 'Trading territory for force preservation' },
      { type: 'ENGAGEMENT', description: 'Enemy counterattack on weakened sector', impact: 'Risk of breakthrough — reserves committed' },
    ],
  };

  // Determine phase from turn number
  let effectivePhase: string;
  if (phase) {
    effectivePhase = phase.toLowerCase();
  } else if (turn <= 3) {
    effectivePhase = 'early';
  } else if (turn <= 8) {
    effectivePhase = 'mid';
  } else {
    effectivePhase = 'late';
  }

  const pool = EVENTS[effectivePhase] || EVENTS.mid;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Calculate daily supply consumption in tons based on force size and intensity.
 */
export function calculateSupplyConsumption(
  forces: number,
  intensity: 'low' | 'medium' | 'high'
): { fuel: number; ammo: number; food: number } {
  // Per-capita daily rates in tons (approximated from military logistics data)
  const rates: Record<string, { fuel: number; ammo: number; food: number }> = {
    low: { fuel: 0.008, ammo: 0.002, food: 0.004 },
    medium: { fuel: 0.015, ammo: 0.008, food: 0.004 },
    high: { fuel: 0.025, ammo: 0.020, food: 0.005 },
  };
  const r = rates[intensity];
  return {
    fuel: Math.round(forces * r.fuel * 10) / 10,
    ammo: Math.round(forces * r.ammo * 10) / 10,
    food: Math.round(forces * r.food * 10) / 10,
  };
}

/**
 * Assess combat effectiveness as a 0-100 score.
 */
export function assessCombatEffectiveness(
  personnel: number,
  initialPersonnel: number,
  equipmentPct: number,
  morale: number
): number {
  const personnelFactor = Math.min(1, personnel / Math.max(initialPersonnel, 1));
  const equipmentFactor = equipmentPct / 100;
  const moraleFactor = morale / 100;

  // Weighted formula: personnel 40%, equipment 35%, morale 25%
  const score = (personnelFactor * 0.4 + equipmentFactor * 0.35 + moraleFactor * 0.25) * 100;

  // Below 30% personnel triggers collapse multiplier
  if (personnelFactor < 0.3) {
    return Math.round(score * 0.5);
  }
  return Math.round(Math.min(100, Math.max(0, score)));
}

/**
 * Generate a formatted Battle Damage Assessment (BDA) text.
 */
export function generateBattleDamageAssessment(engagement: {
  location?: string;
  attackerLosses?: number;
  defenderLosses?: number;
  equipmentDestroyed?: number;
  objectiveStatus?: string;
}): string {
  const lines: string[] = [];
  lines.push('=== BATTLE DAMAGE ASSESSMENT ===');
  lines.push(`DTG: ${new Date().toISOString()}`);
  if (engagement.location) lines.push(`AO: ${engagement.location}`);
  lines.push('');
  lines.push(`FRIENDLY CASUALTIES: ${engagement.attackerLosses ?? 'N/A'}`);
  lines.push(`ENEMY CASUALTIES: ${engagement.defenderLosses ?? 'N/A'}`);
  if (engagement.equipmentDestroyed !== undefined) {
    lines.push(`EQUIPMENT DESTROYED: ${engagement.equipmentDestroyed}`);
  }
  lines.push(`OBJECTIVE STATUS: ${engagement.objectiveStatus || 'PENDING ASSESSMENT'}`);
  lines.push('');
  lines.push('ASSESSMENT: Engagement results are within acceptable parameters.');
  lines.push('RECOMMENDATION: Continue operations as planned.');
  lines.push('=== END BDA ===');
  return lines.join('\n');
}

/**
 * Get weather modifiers as multipliers (0.0 to 1.0).
 */
export function getWeatherModifier(conditions: {
  type?: string;
  visibility_km?: number;
  wind_kph?: number;
  precipitation?: string;
}): { mobility: number; airOps: number; visibility: number } {
  const weatherMods: Record<string, { mobility: number; airOps: number; visibility: number }> = {
    clear: { mobility: 1.0, airOps: 1.0, visibility: 1.0 },
    rain: { mobility: 0.7, airOps: 0.6, visibility: 0.5 },
    snow: { mobility: 0.5, airOps: 0.4, visibility: 0.4 },
    sandstorm: { mobility: 0.4, airOps: 0.2, visibility: 0.2 },
    fog: { mobility: 0.8, airOps: 0.3, visibility: 0.15 },
    monsoon: { mobility: 0.3, airOps: 0.2, visibility: 0.3 },
    'extreme cold': { mobility: 0.4, airOps: 0.5, visibility: 0.6 },
    'extreme heat': { mobility: 0.7, airOps: 0.9, visibility: 0.9 },
  };

  const type = (conditions.type || 'clear').toLowerCase();
  const base = weatherMods[type] || weatherMods.clear;

  // Apply visibility override if provided
  if (conditions.visibility_km !== undefined) {
    const visMod = Math.min(1.0, conditions.visibility_km / 10);
    base.visibility = Math.min(base.visibility, visMod);
  }

  // Apply wind effect on air ops
  if (conditions.wind_kph !== undefined && conditions.wind_kph > 60) {
    base.airOps = Math.min(base.airOps, 0.3);
  }

  return base;
}
