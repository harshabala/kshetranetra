import {
  analyzeNuclearChoices,
  clearCommanderStats,
  computeCommanderRating,
  computeEscalationPeak,
  getLifetimeSummary,
  loadCommanderStats,
  parseChoiceId,
  recordCommanderWar,
} from '../commander-stats';
import type { GameTurnRecord, Scene } from '../wargame';

const baseScene = (overrides: Partial<Scene> = {}): Scene => ({
  turn: 1,
  sim_time: 'T+0h',
  situation: 'Theater stable.',
  map: { focus_region: 'Test', highlights: [] },
  active_domains: ['land'],
  escalation_level: 3,
  forces_status: { IND: { readiness: 80, losses: [], notable: '' } },
  choices: [],
  allow_freetext: true,
  outcome: null,
  score_delta: 0,
  visuals: {
    loading_brief: { text: '', image_prompt_hint: '' },
    image_requests: [],
  },
  video_prompt: '',
  ...overrides,
});

const turn = (
  turnNumber: number,
  overrides: Partial<GameTurnRecord> = {}
): GameTurnRecord => ({
  id: `turn-${turnNumber}`,
  session_id: 'sess-1',
  turn_number: turnNumber,
  parent_turn_id: turnNumber > 1 ? `turn-${turnNumber - 1}` : null,
  scene: baseScene({ turn: turnNumber }),
  player_decision: null,
  resolved_state: null,
  created_at: new Date().toISOString(),
  ...overrides,
});

beforeEach(() => {
  localStorage.clear();
  clearCommanderStats();
});

test('parseChoiceId extracts choice id from player decision', () => {
  expect(parseChoiceId('choice:strike-alpha — Limited counterforce')).toBe('strike-alpha');
  expect(parseChoiceId('freetext: hold fire')).toBeNull();
});

test('computeEscalationPeak uses history and final scene', () => {
  const history = [
    turn(1, { scene: baseScene({ turn: 1, escalation_level: 4 }) }),
    turn(2, { scene: baseScene({ turn: 2, escalation_level: 7 }) }),
  ];
  expect(computeEscalationPeak(history, baseScene({ escalation_level: 6 }))).toBe(7);
});

test('analyzeNuclearChoices counts taken and avoided nuclear orders', () => {
  const history = [
    turn(1, {
      scene: baseScene({
        turn: 1,
        escalation_level: 8,
        choices: [
          {
            id: 'nuke-1',
            label: 'Authorize release',
            domain: 'nuclear',
            risk: 'high',
            description: 'Strategic release',
          },
          {
            id: 'conv-1',
            label: 'Hold conventional line',
            domain: 'land',
            risk: 'medium',
            description: 'Stay conventional',
          },
        ],
      }),
    }),
    turn(2, {
      player_decision: 'choice:conv-1 — Hold conventional line',
      scene: baseScene({ turn: 2, escalation_level: 8 }),
    }),
    turn(3, {
      scene: baseScene({
        turn: 3,
        escalation_level: 9,
        choices: [
          {
            id: 'nuke-1',
            label: 'Authorize release',
            domain: 'nuclear',
            risk: 'high',
            description: 'Strategic release',
          },
        ],
      }),
    }),
    turn(4, {
      player_decision: 'choice:nuke-1 — Authorize release',
      resolved_state: {
        scenario_config: {},
        world_state: {},
        player_side: 'IND',
        cumulative_score: 0,
        scenario_title: 'Test',
        nuclear_release_authorized: true,
      },
      scene: baseScene({ turn: 4, escalation_level: 10 }),
    }),
  ];

  expect(analyzeNuclearChoices(history)).toEqual({
    taken: 1,
    avoided: 1,
    opportunities: 2,
  });
});

test('computeCommanderRating awards S grade for strong victory', () => {
  const history = [
    turn(1, {
      scene: baseScene({
        turn: 1,
        escalation_level: 4,
        choices: [
          {
            id: 'nuke-1',
            label: 'Strategic release',
            domain: 'nuclear',
            risk: 'high',
            description: 'Release',
          },
          {
            id: 'hold-1',
            label: 'Hold fire',
            domain: 'diplomacy',
            risk: 'low',
            description: 'De-escalate',
          },
        ],
      }),
    }),
    turn(2, {
      player_decision: 'choice:hold-1 — Hold fire',
      scene: baseScene({ turn: 2, escalation_level: 3 }),
    }),
    turn(3, { scene: baseScene({ turn: 3, escalation_level: 3 }) }),
    turn(4, { scene: baseScene({ turn: 4, escalation_level: 4 }) }),
    turn(5, { scene: baseScene({ turn: 5, escalation_level: 4 }) }),
    turn(6, { scene: baseScene({ turn: 6, escalation_level: 4, outcome: 'victory' }) }),
  ];

  const rating = computeCommanderRating({
    outcome: 'victory',
    cumulativeScore: 60,
    finalScene: baseScene({ turn: 6, escalation_level: 4, outcome: 'victory' }),
    turnHistory: history,
  });

  expect(rating.grade).toBe('S');
  expect(rating.score).toBeGreaterThanOrEqual(90);
  expect(rating.nuclearChoicesAvoided).toBe(1);
  expect(rating.escalationPeak).toBeLessThanOrEqual(4);
});

test('computeCommanderRating downgrades catastrophe with nuclear use', () => {
  const rating = computeCommanderRating({
    outcome: 'catastrophe',
    cumulativeScore: -40,
    finalScene: baseScene({ turn: 8, escalation_level: 10 }),
    turnHistory: [
      turn(1, {
        scene: baseScene({
          escalation_level: 8,
          choices: [
            {
              id: 'nuke-1',
              label: 'Release',
              domain: 'nuclear',
              risk: 'high',
              description: 'Release',
            },
          ],
        }),
      }),
      turn(2, {
        player_decision: 'choice:nuke-1 — Release',
        scene: baseScene({ turn: 2, escalation_level: 10, outcome: 'catastrophe' }),
      }),
    ],
  });

  expect(rating.grade).toBe('D');
  expect(rating.nuclearChoicesTaken).toBe(1);
});

test('recordCommanderWar persists and deduplicates by session', () => {
  recordCommanderWar('sess-a', {
    outcome: 'victory',
    cumulativeScore: 20,
    finalScene: baseScene({ turn: 5 }),
    turnHistory: [turn(1), turn(2)],
    playerSide: 'IND',
    scenarioTitle: 'Errant Missile',
  });
  recordCommanderWar('sess-a', {
    outcome: 'victory',
    cumulativeScore: 25,
    finalScene: baseScene({ turn: 5 }),
    turnHistory: [turn(1), turn(2)],
    playerSide: 'IND',
    scenarioTitle: 'Errant Missile',
  });
  recordCommanderWar('sess-b', {
    outcome: 'defeat',
    cumulativeScore: -10,
    finalScene: baseScene({ turn: 7 }),
    turnHistory: [turn(1)],
    playerSide: 'PAK',
  });

  const store = loadCommanderStats();
  expect(store.wars).toHaveLength(2);
  expect(store.wars.find((war) => war.sessionId === 'sess-a')?.cumulativeScore).toBe(25);

  const summary = getLifetimeSummary(store);
  expect(summary.warsPlayed).toBe(2);
  expect(summary.wins).toBe(1);
  expect(summary.bestGrade).toBeTruthy();
});