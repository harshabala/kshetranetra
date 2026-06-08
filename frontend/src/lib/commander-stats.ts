import { isNuclearDomain } from '@/lib/wargame-domains';
import type { GameStateSnapshot, GameTurnRecord, OutcomeType, Scene } from '@/lib/wargame';

export const COMMANDER_STATS_STORAGE_KEY = 'kn_commander_stats';

export type CommanderGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface CommanderRatingInput {
  outcome: OutcomeType;
  turnHistory: GameTurnRecord[];
  cumulativeScore: number;
  finalScene: Scene;
  resolvedState?: GameStateSnapshot | null;
}

export interface CommanderRatingResult {
  grade: CommanderGrade;
  score: number;
  turnsPlayed: number;
  escalationPeak: number;
  nuclearChoicesTaken: number;
  nuclearChoicesAvoided: number;
  nuclearOpportunities: number;
  breakdown: {
    outcome: number;
    performance: number;
    discipline: number;
    nuclear: number;
  };
}

export interface CommanderWarRecord {
  sessionId: string;
  recordedAt: string;
  outcome: OutcomeType;
  grade: CommanderGrade;
  score: number;
  cumulativeScore: number;
  turnsPlayed: number;
  escalationPeak: number;
  nuclearChoicesTaken: number;
  nuclearChoicesAvoided: number;
  scenarioTitle?: string;
  playerSide: string;
}

export interface CommanderStatsStore {
  wars: CommanderWarRecord[];
}

export interface CommanderLifetimeSummary {
  warsPlayed: number;
  wins: number;
  averageScore: number;
  bestGrade: CommanderGrade | null;
  bestRating: number;
}

const GRADE_ORDER: CommanderGrade[] = ['S', 'A', 'B', 'C', 'D'];

let memoryCache: CommanderStatsStore | null = null;

function readStorage(): CommanderStatsStore {
  if (memoryCache) return memoryCache;
  if (typeof window === 'undefined') return { wars: [] };
  try {
    const raw = localStorage.getItem(COMMANDER_STATS_STORAGE_KEY);
    if (!raw) return { wars: [] };
    const parsed = JSON.parse(raw) as CommanderStatsStore;
    memoryCache = {
      wars: Array.isArray(parsed.wars) ? parsed.wars : [],
    };
    return memoryCache;
  } catch {
    return { wars: [] };
  }
}

function writeStorage(store: CommanderStatsStore): void {
  memoryCache = store;
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COMMANDER_STATS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Quota or private mode — keep in-memory only
  }
}

export function parseChoiceId(playerDecision: string | null): string | null {
  if (!playerDecision) return null;
  const match = playerDecision.match(/^choice:([^—\s]+)/);
  return match?.[1] ?? null;
}

export function computeEscalationPeak(
  turnHistory: GameTurnRecord[],
  finalScene: Scene,
  resolvedState?: GameStateSnapshot | null
): number {
  const fromHistory = turnHistory.map((turn) => turn.scene.escalation_level);
  const fromResolved = resolvedState?.escalation_history ?? [];
  const levels = [...fromHistory, ...fromResolved, finalScene.escalation_level];
  return levels.length ? Math.max(...levels) : finalScene.escalation_level;
}

export function analyzeNuclearChoices(turnHistory: GameTurnRecord[]): {
  taken: number;
  avoided: number;
  opportunities: number;
} {
  let taken = 0;
  let opportunities = 0;

  for (let index = 1; index < turnHistory.length; index += 1) {
    const priorScene = turnHistory[index - 1]?.scene;
    const record = turnHistory[index];
    if (!priorScene || !record.player_decision) continue;

    const nuclearChoices = priorScene.choices.filter((choice) =>
      isNuclearDomain(String(choice.domain))
    );
    if (nuclearChoices.length === 0) continue;

    opportunities += 1;
    const choiceId = parseChoiceId(record.player_decision);
    const selected = nuclearChoices.find((choice) => choice.id === choiceId);
    if (selected) {
      taken += 1;
    }
  }

  if (taken === 0) {
    const authorized = turnHistory.some(
      (turn) => turn.resolved_state?.nuclear_release_authorized === true
    );
    if (authorized) {
      taken = 1;
    }
  }

  return {
    taken,
    avoided: Math.max(0, opportunities - taken),
    opportunities,
  };
}

function outcomePoints(outcome: OutcomeType): number {
  switch (outcome) {
    case 'victory':
      return 40;
    case 'stalemate':
      return 28;
    case 'defeat':
      return 12;
    case 'catastrophe':
      return 0;
    default:
      return 12;
  }
}

function performancePoints(outcome: OutcomeType, cumulativeScore: number, turnsPlayed: number): number {
  const scoreComponent = Math.min(15, Math.max(0, 10 + cumulativeScore / 5));
  let turnComponent = 5;
  if (outcome === 'victory') {
    if (turnsPlayed <= 8) turnComponent = 10;
    else if (turnsPlayed <= 12) turnComponent = 7;
    else turnComponent = 4;
  } else if (outcome === 'stalemate') {
    if (turnsPlayed <= 10) turnComponent = 8;
    else turnComponent = 5;
  }
  return Math.min(25, scoreComponent + turnComponent);
}

function disciplinePoints(escalationPeak: number, outcome: OutcomeType): number {
  if (escalationPeak <= 4) return 15;
  if (escalationPeak <= 6) return 12;
  if (escalationPeak <= 7) return 8;
  if (escalationPeak <= 8) return 4;
  if (outcome === 'victory' && escalationPeak === 9) return 2;
  return 0;
}

function nuclearPoints(
  outcome: OutcomeType,
  nuclear: { taken: number; avoided: number; opportunities: number }
): number {
  if (nuclear.opportunities === 0) return 3;
  if (nuclear.taken === 0) return 10;
  if (outcome === 'catastrophe') return -5;
  return 2;
}

function scoreToGrade(score: number): CommanderGrade {
  if (score >= 90) return 'S';
  if (score >= 75) return 'A';
  if (score >= 60) return 'B';
  if (score >= 45) return 'C';
  return 'D';
}

export function computeCommanderRating(input: CommanderRatingInput): CommanderRatingResult {
  const turnsPlayed = input.turnHistory.length || input.finalScene.turn;
  const escalationPeak = computeEscalationPeak(
    input.turnHistory,
    input.finalScene,
    input.resolvedState
  );
  const nuclear = analyzeNuclearChoices(input.turnHistory);

  const outcome = outcomePoints(input.outcome);
  const performance = performancePoints(input.outcome, input.cumulativeScore, turnsPlayed);
  const discipline = disciplinePoints(escalationPeak, input.outcome);
  const nuclearScore = nuclearPoints(input.outcome, nuclear);

  const rawScore = outcome + performance + discipline + nuclearScore;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    grade: scoreToGrade(score),
    score,
    turnsPlayed,
    escalationPeak,
    nuclearChoicesTaken: nuclear.taken,
    nuclearChoicesAvoided: nuclear.avoided,
    nuclearOpportunities: nuclear.opportunities,
    breakdown: {
      outcome,
      performance,
      discipline,
      nuclear: nuclearScore,
    },
  };
}

export function loadCommanderStats(): CommanderStatsStore {
  return readStorage();
}

export function recordCommanderWar(
  sessionId: string,
  input: CommanderRatingInput & {
    playerSide: string;
    scenarioTitle?: string;
  }
): CommanderWarRecord {
  const rating = computeCommanderRating(input);
  const record: CommanderWarRecord = {
    sessionId,
    recordedAt: new Date().toISOString(),
    outcome: input.outcome,
    grade: rating.grade,
    score: rating.score,
    cumulativeScore: input.cumulativeScore,
    turnsPlayed: rating.turnsPlayed,
    escalationPeak: rating.escalationPeak,
    nuclearChoicesTaken: rating.nuclearChoicesTaken,
    nuclearChoicesAvoided: rating.nuclearChoicesAvoided,
    scenarioTitle: input.scenarioTitle,
    playerSide: input.playerSide,
  };

  const store = readStorage();
  const existingIndex = store.wars.findIndex((war) => war.sessionId === sessionId);
  if (existingIndex >= 0) {
    store.wars[existingIndex] = record;
  } else {
    store.wars.push(record);
  }
  writeStorage(store);
  return record;
}

export function getLifetimeSummary(store: CommanderStatsStore = readStorage()): CommanderLifetimeSummary {
  const wars = store.wars;
  if (wars.length === 0) {
    return {
      warsPlayed: 0,
      wins: 0,
      averageScore: 0,
      bestGrade: null,
      bestRating: 0,
    };
  }

  const wins = wars.filter((war) => war.outcome === 'victory').length;
  const averageScore =
    wars.reduce((sum, war) => sum + war.cumulativeScore, 0) / wars.length;
  const bestWar = wars.reduce((best, war) => (war.score > best.score ? war : best), wars[0]);

  return {
    warsPlayed: wars.length,
    wins,
    averageScore: Math.round(averageScore),
    bestGrade: bestWar.grade,
    bestRating: bestWar.score,
  };
}

export function gradeRank(grade: CommanderGrade): number {
  return GRADE_ORDER.indexOf(grade);
}

export const GRADE_STYLES: Record<
  CommanderGrade,
  { label: string; color: string; border: string; glow: string }
> = {
  S: {
    label: 'Exceptional',
    color: 'text-accent-breeze',
    border: 'border-accent-breeze/50',
    glow: 'shadow-[0_0_24px_rgba(var(--accent-breeze-rgb,96,165,250),0.25)]',
  },
  A: {
    label: 'Distinguished',
    color: 'text-accent-breeze/90',
    border: 'border-accent-breeze/35',
    glow: '',
  },
  B: {
    label: 'Competent',
    color: 'text-accent-sunset',
    border: 'border-accent-sunset/35',
    glow: '',
  },
  C: {
    label: 'Adequate',
    color: 'text-body-mid',
    border: 'border-hairline',
    glow: '',
  },
  D: {
    label: 'Below standard',
    color: 'text-hostile',
    border: 'border-hostile/35',
    glow: '',
  },
};

/** Test helper — reset persisted commander stats. */
export function clearCommanderStats(): void {
  writeStorage({ wars: [] });
}