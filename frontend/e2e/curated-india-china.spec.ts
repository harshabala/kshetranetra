import { expect, test, type Page } from '@playwright/test';

const SESSION_ID = 'curated-india-china-session';
const source = {
  key: 'mea-lac-2024',
  confidence: 'high',
  title: 'MEA LAC disengagement statement',
  url: 'https://example.test/mea-lac',
};

const trigger = {
  id: 'patrol-contact',
  title: 'Patrol contact at Depsang',
  summary: 'A patrol contact at Depsang creates competing reports of a border incursion.',
  citations: [source],
};

function scene(turn: number, options: { outcome?: 'victory'; nuclear?: boolean } = {}) {
  const rung = turn === 1 ? 5 : turn === 2 ? 4 : turn === 3 ? 12 : 14;
  return {
    turn,
    sim_time: `Day ${turn}, 0800 IST`,
    situation: options.outcome
      ? 'Release authority is exercised after diplomatic options fail; the simulation ends in a contained victory.'
      : `Turn ${turn}: Indian and Chinese formations remain in contact while crisis channels remain open.`,
    map: {
      focus_region: 'Ladakh / Line of Actual Control',
      highlights: [{ region: 'Depsang', coords: [34.8, 78.2], intensity: 'high', label: 'Depsang', why: 'Patrol contact' }],
    },
    active_domains: options.nuclear ? ['nuclear', 'diplomacy'] : ['land', 'diplomacy'],
    escalation_level: rung,
    forces_status: {
      IND: { readiness: 82, losses: [], notable: 'Northern Command on alert' },
      CHN: { readiness: 80, losses: [], notable: 'Western Theater monitoring' },
    },
    choices: options.outcome
      ? []
      : turn === 1
        ? [
            { id: 'off-ramp', label: 'Open corps commander hotline', domain: 'diplomacy', risk: 'low', description: 'Offer a verified disengagement channel.' },
            { id: 'hold-line', label: 'Hold defensive positions', domain: 'land', risk: 'medium', description: 'Maintain positions without crossing the line.' },
          ]
        : turn === 2
          ? [{ id: 'reinforce', label: 'Reinforce mountain defenses', domain: 'land', risk: 'medium', description: 'Move reserves to the sector.' }]
          : turn === 3
            ? [{ id: 'nuclear-signal', label: 'Authorize nuclear signaling', domain: 'nuclear', risk: 'high', description: 'Request release authority for a strategic signal.' }]
            : [{ id: 'stabilize', label: 'Accept verified de-escalation', domain: 'diplomacy', risk: 'low', description: 'Accept the verified disengagement package.' }],
    allow_freetext: false,
    outcome: options.outcome ? 'victory' : null,
    score_delta: options.outcome ? 18 : 4,
    visuals: { loading_brief: { text: 'Curated India-China briefing.', image_prompt_hint: 'Diagrammatic theater overview' }, image_requests: [], image_status: {} },
    video_prompt: '',
    scenario_pack: { slug: 'india-china-2026', version: 1 },
    trigger,
    ladder_state: {
      rung,
      label: turn === 2 ? 'Crisis signaling' : turn === 3 ? 'Nuclear signaling' : 'Limited conventional pressure',
      description: 'The authored ladder makes the escalation mechanism visible.',
      allowed_domains: options.nuclear ? ['nuclear', 'diplomacy'] : ['land', 'diplomacy'],
      off_ramps: turn < 3 ? ['Verified disengagement through the corps commander hotline'] : [],
      citations: [source],
    },
    red_commander_plan: {
      actor: 'PLA Western Theater Command',
      mlcoa: { summary: 'Maintain defensive posture while testing the hotline.', domain: 'land', risk: 'medium' },
      mdcoa: { summary: 'Expand pressure toward another sector.', domain: 'land', risk: 'high' },
      rationale: 'Active Defense doctrine treats uncontrolled reinforcement as a warning signal.',
    },
    analyst_note: { summary: 'The hotline is an off-ramp; using it lowers misperception risk.', citations: [source] },
    adjudication: { force_modifier: 0.1, terrain_modifier: -0.1, logistics_modifier: 0, doctrine_modifier: 0.1, roll: 0.4, success_probability: 0.6, rationale: ['Curated deterministic adjudication'] },
  };
}

function session(status = 'active', currentTurn = 1) {
  return {
    id: SESSION_ID, user_id: 'guest', scenario_id: 'india-china-lac', scenario_pack_slug: 'india-china-2026', scenario_pack_version: 1,
    player_side: 'IND', status, current_turn: currentTurn, parent_session_id: null, branch_from_turn_id: null,
    share_token: null, title: 'India-China curated crisis', outcome: status === 'complete' ? 'victory' : null,
    final_score: status === 'complete' ? 30 : null, created_at: '2026-07-16T00:00:00Z', updated_at: '2026-07-16T00:00:00Z',
  };
}

function turnRecords(scenes: ReturnType<typeof scene>[]) {
  return scenes.map((item) => ({
    id: `turn-${item.turn}`, session_id: SESSION_ID, turn_number: item.turn, parent_turn_id: null,
    scene: item, player_decision: item.turn === 1 ? 'Open corps commander hotline' : null,
    resolved_state: { scenario_title: 'India-China curated crisis', cumulative_score: item.turn * 4, decisive_factors: ['Used a cited off-ramp'] },
    created_at: '2026-07-16T00:00:00Z',
  }));
}

async function installDeterministicCuratedApi(page: Page) {
  const scenes = [scene(1), scene(2), scene(3), scene(4, { nuclear: true }), scene(5, { outcome: 'victory', nuclear: true })];
  let decided = 0;
  let shareCalls = 0;
  const unexpectedApiCalls: string[] = [];

  // Register this first: later, endpoint-specific routes take precedence.  Any
  // newly introduced API dependency therefore fails closed instead of receiving
  // a deceptive empty success response.
  await page.route('**/api/**', async (route) => {
    unexpectedApiCalls.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Unexpected API request in curated E2E fixture' }) });
  });

  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'guest' }) }));
  await page.route('**/api/auth/dev-guest', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: 'test-token', user_id: 'guest', email: 'guest@example.test', role: 'guest' }) }));
  await page.route('**/api/client-logs', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/settings/llm', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ provider: 'composer', engine_ready: true, reachable: true }) }));
  await page.route('**/api/settings/image', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ provider: 'mock', enabled: false }) }));
  await page.route('**/api/osint/events**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: [] }) }));
  await page.route('**/api/nuclear', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify([]) }));
  await page.route('**/api/wargame/telemetry/summary', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ sessions_with_turns: 0, avg_llm_calls: 0 }) }));
  await page.route('**/api/wargame/presets', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ presets: [{ id: 'india-china-lac', title: 'LAC ESCALATION', subtitle: 'India vs China — Ladakh Border', briefing: 'Curated India-China scenario.', prompt: 'Curated India-China prompt', region: { lat: 34.5, lng: 77.5 }, tags: ['asia'], sides: ['IND', 'CHN'], default_side: 'IND', triggers: [trigger] }] }) }));
  await page.route('**/api/wargame/start', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toMatchObject({ preset_id: 'india-china-lac', trigger_id: 'patrol-contact', player_side: 'IND' });
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: SESSION_ID, session: session(), turn: scenes[0] }) });
  });
  await page.route(`**/api/wargame/${SESSION_ID}/turns`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: SESSION_ID, turns: turnRecords(scenes.slice(0, decided + 1)) }) }));
  await page.route('**/api/wargame/sessions', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ sessions: [{ ...session('complete', 4), scenario_title: 'India-China curated crisis' }] }) }));
  await page.route(`**/api/wargame/${SESSION_ID}`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session: session('complete', 4), current_turn: scenes[3], resolved_state: { scenario_title: 'India-China curated crisis' } }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/branch`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: 'branch-session', session: session('active', 2) }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/share`, (route) => {
    shareCalls += 1;
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ share_url: '/shared/wargame/curated-share' }) });
  });
  await page.route(`**/api/wargame/${SESSION_ID}/images/status?*`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: SESSION_ID, turn: 1, image_status: {} }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/image/**`, (route) => route.fulfill({ status: 204 }));
  await page.route(`**/api/wargame/${SESSION_ID}/recap/estimate`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ estimated_usd: 0, clips: 0 }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/recap/status`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'idle' }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/decide/stream`, async (route) => {
    const body = route.request().postDataJSON() as { choice_id?: string; nuclear_release_confirmed?: boolean };
    if (decided === 0) expect(body.choice_id).toBe('off-ramp');
    if (decided === 1) expect(body.choice_id).toBe('reinforce');
    if (decided === 2) expect(body).toMatchObject({ choice_id: 'nuclear-signal', nuclear_release_confirmed: true });
    if (decided === 3) expect(body.choice_id).toBe('stabilize');
    decided += 1;
    const next = scenes[decided];
    await route.fulfill({ contentType: 'text/event-stream', body: `event: complete\ndata: ${JSON.stringify({ scene: next })}\n\n` });
  });

  return () => {
    expect(shareCalls).toBeGreaterThan(0);
    expect(unexpectedApiCalls).toEqual([]);
  };
}

async function enterTheater(page: Page) {
  // The UI intentionally pauses after escalation changes. A golden path must
  // acknowledge that safety gate when it appears before entering the theater.
  const acknowledge = page.getByRole('button', { name: /acknowledge & continue/i });
  const enter = page.getByRole('button', { name: /enter theater/i });
  const nextStep = await Promise.any([
    acknowledge.waitFor({ state: 'visible', timeout: 8_000 }).then(() => 'acknowledge'),
    enter.waitFor({ state: 'visible', timeout: 8_000 }).then(() => 'enter'),
  ]);
  if (nextStep === 'acknowledge') await acknowledge.click();
  await expect(enter).toBeEnabled({ timeout: 8_000 });
  await enter.click();
  await expect(page.getByText('Selected crisis trigger', { exact: true })).toBeVisible();
}

test.describe('Curated India-China deterministic path', () => {
  test.setTimeout(60_000);

  test('preserves cited provenance through five turns, nuclear gate, AAR, share, and replay', async ({ page }) => {
    const assertNoUnexpectedApiCalls = await installDeterministicCuratedApi(page);
    await page.goto('/play?preset=india-china-lac');

    await expect(page.getByRole('button', { name: /patrol contact at depsang/i })).toBeVisible();
    await page.getByRole('button', { name: /patrol contact at depsang/i }).click();
    await page.getByRole('button', { name: /^start war$/i }).click();
    await enterTheater(page);

    await expect(page.getByRole('link', { name: /MEA LAC disengagement statement/i }).first()).toBeVisible();
    await expect(page.getByText(/available off-ramps/i)).toBeVisible();
    await page.getByRole('button', { name: /open corps commander hotline/i }).click();
    await enterTheater(page);

    await expect(page.getByText(/the hotline is an off-ramp/i)).toBeVisible();
    await page.getByRole('button', { name: /reinforce mountain defenses/i }).click();
    await enterTheater(page);

    await page.getByRole('button', { name: /authorize nuclear signaling/i }).click();
    await expect(page.getByRole('alertdialog', { name: /nuclear order confirmation/i })).toBeVisible();
    await page.getByRole('button', { name: /confirm release authority/i }).click();
    await enterTheater(page);

    await page.getByRole('button', { name: /accept verified de-escalation/i }).click();
    await enterTheater(page);

    await expect(page.getByText('After-action report', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Cited escalation ladder trajectory')).toContainText('T5: 14/16');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: /copy link/i }).click();

    await page.goto(`/my-wars/replay/${SESSION_ID}`);
    await expect(page.getByRole('heading', { name: 'India-China curated crisis' })).toBeVisible();
    await page.getByRole('button', { name: /branch from here/i }).click();
    await expect(page.getByRole('heading', { name: 'Timeline branched' })).toBeVisible();
    assertNoUnexpectedApiCalls();
  });
});
