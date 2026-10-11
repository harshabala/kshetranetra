import type { Scene } from '@/lib/wargame';

const legacyScene: Scene = {
  turn: 1,
  sim_time: 'Day 0, 0312',
  situation: 'Legacy scene remains playable.',
  map: { focus_region: 'Punjab border', highlights: [{ region: 'Sialkot', coords: [32.49, 74.53], intensity: 'high', label: 'Alert', why: 'Legacy fixture' }] },
  active_domains: ['land'],
  escalation_level: 4,
  forces_status: { IND: { readiness: 0.75, losses: [], notable: 'Alert' } },
  choices: [],
  allow_freetext: true,
  outcome: null,
  score_delta: 0,
  visuals: { loading_brief: { text: 'Loading', image_prompt_hint: 'map' }, image_requests: [] },
  video_prompt: 'Legacy briefing.',
};

describe('scenario pack v2 scene contract', () => {
  it('keeps scenario-pack fields optional for legacy scenes', () => {
    expect(legacyScene.scenario_pack).toBeUndefined();
    expect(legacyScene.trigger).toBeUndefined();
    expect(legacyScene.ladder_state).toBeUndefined();
  });

  it('accepts sourced pack, trigger, and ladder metadata', () => {
    const scene: Scene = {
      ...legacyScene,
      scenario_pack: { slug: 'india-china-2026', version: 1 },
      trigger: { id: 'patrol-contact', title: 'Patrol contact', summary: 'A contact occurs.', citations: [{ key: 'source-1', confidence: 'high' }] },
      ladder_state: { rung: 4, label: 'Signaling', description: 'Limited military signaling.', citations: [{ key: 'source-1', confidence: 'high' }] },
    };

    expect(scene.scenario_pack?.slug).toBe('india-china-2026');
    expect(scene.ladder_state?.rung).toBe(4);
  });
});
