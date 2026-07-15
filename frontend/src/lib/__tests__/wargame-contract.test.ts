import {
  SCENE_CONTRACT_FIELDS,
  type Scene,
} from '@/lib/wargame';

/** Minimal valid Scene fixture aligned with backend tests/test_wargame.py. */
const MOCK_SCENE: Scene = {
  turn: 1,
  sim_time: 'Day 0, 0312',
  situation: 'A BrahMos missile lands in Pakistan.',
  map: {
    focus_region: 'Punjab border / LoC',
    highlights: [
      {
        region: 'Sialkot sector',
        coords: [32.49, 74.53],
        intensity: 'high',
        label: 'PAF scrambles',
        why: 'Response to the incident',
      },
    ],
  },
  active_domains: ['land', 'air', 'diplomacy'],
  escalation_level: 4,
  forces_status: {
    IND: { readiness: 0.75, losses: [], notable: 'Strike Corps on alert' },
    PAK: { readiness: 0.8, losses: [], notable: 'PAF at readiness' },
  },
  choices: [
    {
      id: 'c1',
      label: 'Issue public apology',
      domain: 'diplomacy',
      risk: 'low',
      description: 'De-escalate immediately',
    },
  ],
  allow_freetext: true,
  outcome: null,
  score_delta: 0,
  visuals: {
    loading_brief: {
      text: 'Pakistan weighs its response.',
      image_prompt_hint: 'diagrammatic map of Punjab border',
    },
    image_requests: [
      {
        slot: 'hero',
        type: 'satellite',
        prompt_hint: 'night satellite view near Sialkot',
      },
    ],
  },
  video_prompt: 'Breaking news: missile incident on the India-Pakistan border.',
  llm_degradation: null,
  scenario_pack: null,
  trigger: null,
  ladder_state: null,
  red_commander_plan: null,
  analyst_note: null,
  adjudication: null,
};

describe('wargame Scene contract', () => {
  it('exports all §4 canonical Scene fields', () => {
    expect(SCENE_CONTRACT_FIELDS).toEqual([
      'turn',
      'sim_time',
      'situation',
      'map',
      'active_domains',
      'escalation_level',
      'forces_status',
      'choices',
      'allow_freetext',
      'outcome',
      'score_delta',
      'visuals',
      'video_prompt',
      'llm_degradation',
      'scenario_pack',
      'trigger',
      'ladder_state',
      'red_commander_plan',
      'analyst_note',
      'adjudication',
    ]);
  });

  it('accepts a fixture with nested map, visuals, and choices', () => {
    for (const field of SCENE_CONTRACT_FIELDS) {
      expect(MOCK_SCENE).toHaveProperty(field);
    }
    expect(MOCK_SCENE.map.highlights[0].coords).toHaveLength(2);
    expect(MOCK_SCENE.visuals.loading_brief.text).toBeTruthy();
    expect(MOCK_SCENE.escalation_level).toBeGreaterThanOrEqual(1);
    expect(MOCK_SCENE.escalation_level).toBeLessThanOrEqual(16);
  });
});
