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
  const rung = turn === 1 ? 5 : turn === 2 ? 4 : turn === 3 ? 12 : turn === 4 ? 13 : 14;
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
            : turn === 4
              ? [{ id: 'stabilize', label: 'Accept verified de-escalation', domain: 'diplomacy', risk: 'low', description: 'Accept the verified disengagement package.' }]
              : [{ id: 'verify-withdrawal', label: 'Verify the withdrawal', domain: 'diplomacy', risk: 'low', description: 'Confirm disengagement before ending the crisis.' }],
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
  const scenes = [
    scene(1),
    scene(2),
    scene(3),
    scene(4, { nuclear: true }),
    scene(5, { nuclear: true }),
    scene(6, { outcome: 'victory', nuclear: true }),
  ];
  let decided = 0;
  let shareCalls = 0;
  let registered = false;
  let engineConfigured = false;
  const unexpectedApiCalls: string[] = [];

  // Register this first: later, endpoint-specific routes take precedence.  Any
  // newly introduced API dependency therefore fails closed instead of receiving
  // a deceptive empty success response.
  await page.route('**/api/**', async (route) => {
    unexpectedApiCalls.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Unexpected API request in curated E2E fixture' }) });
  });

  await page.route('**/api/auth/me', (route) => route.fulfill({ status: registered ? 200 : 401, contentType: 'application/json', body: JSON.stringify(registered ? { id: 'test-user', email: 'release@example.test', role: 'user', email_verified: false } : { detail: 'anonymous' }) }));
  await page.route('**/api/auth/register', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toMatchObject({ email: 'release@example.test', password: 'SafeTestPassword123!', accept_terms: true });
    registered = true;
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ access_token: 'test-token', user_id: 'test-user', email: 'release@example.test', role: 'user', email_verified: false }) });
  });
  await page.route('**/api/client-logs', (route) => route.fulfill({ status: 204 }));
  // Sockets authenticate with single-use tickets issued over the API.
  await page.route('**/api/auth/ws-ticket', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ticket: 'e2e-ticket', expires_in: 30 }) }));
  await page.route('**/api/settings/llm', async (route) => {
    const configured = { provider: 'composer', model: 'composer', api_key_set: false, engine_ready: engineConfigured, reachable: engineConfigured, generation_ok: engineConfigured };
    if (route.request().method() === 'PUT') {
      expect(route.request().postDataJSON()).toMatchObject({ provider: 'composer' });
      engineConfigured = true;
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...configured, engine_ready: engineConfigured, reachable: engineConfigured, generation_ok: engineConfigured }) });
  });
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
  await page.route('**/api/wargame/sessions', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ sessions: [{ ...session('complete', 6), scenario_title: 'India-China curated crisis' }] }) }));
  await page.route(`**/api/wargame/${SESSION_ID}`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session: session('complete', 6), current_turn: scenes[5], resolved_state: { scenario_title: 'India-China curated crisis' } }) }));
  await page.route(`**/api/wargame/${SESSION_ID}/branch`, (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: 'branch-session', session: session('active', 2) }) }));
  // Branching opens the new timeline in /play, which loads it like any session.
  const branched = { ...session('active', 2), id: 'branch-session', parent_session_id: SESSION_ID };
  await page.route('**/api/wargame/branch-session', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session: branched, current_turn: scenes[1], resolved_state: null }) }));
  await page.route('**/api/wargame/branch-session/turns', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ session_id: 'branch-session', turns: turnRecords(scenes.slice(0, 2)) }) }));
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
    if (decided === 4) expect(body.choice_id).toBe('verify-withdrawal');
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
  // After a decision the UI may show, in any order and after a variable
  // delay: the resolve/briefing overlay (auto-advances after ~4.2s, with an
  // "Enter theater" shortcut) and the escalation safety gate ("Acknowledge &
  // continue"). Later turns can also return straight to the theater. Poll
  // until the theater is visible with no overlay left, handling whichever
  // gate is showing; clicks are best-effort because overlays can detach.
  const acknowledge = page.getByRole('button', { name: /acknowledge & continue/i });
  const enter = page.getByRole('button', { name: /enter theater/i });
  const theater = page.getByText('Selected crisis trigger', { exact: true });
  const deadline = Date.now() + 45_000;
  let settledChecks = 0;
  while (Date.now() < deadline) {
    if (await acknowledge.isVisible()) {
      await acknowledge.click({ timeout: 2_000 }).catch(() => undefined);
      settledChecks = 0;
    } else if (await enter.isEnabled({ timeout: 250 }).catch(() => false)) {
      await enter.click({ timeout: 2_000 }).catch(() => undefined);
      settledChecks = 0;
    } else if (await theater.isVisible()) {
      // Require the theater to stay overlay-free briefly, since a gate can
      // open just after the theater first renders.
      settledChecks += 1;
      if (settledChecks >= 3) break;
    } else {
      settledChecks = 0;
    }
    await page.waitForTimeout(500);
  }
  await expect(acknowledge).toBeHidden();
  await expect(theater).toBeVisible();
}

test.describe('Curated India-China deterministic path', () => {
  // Six briefing overlays (each auto-advances after ~4.2s) plus registration and
  // replay: 60s left no headroom on shared CI runners (passed and timed out on
  // identical commits). Assertions are unchanged.
  test.setTimeout(150_000);

  test('registers, configures, then preserves cited provenance through five resolutions, nuclear gate, AAR, share, and replay', async ({ page }) => {
    const assertNoUnexpectedApiCalls = await installDeterministicCuratedApi(page);
    await page.goto('/register?next=/settings/simulation');
    await page.getByLabel('Email').fill('release@example.test');
    await page.getByLabel(/password \(min 8 characters\)/i).fill('SafeTestPassword123!');
    await page.getByLabel('Confirm password').fill('SafeTestPassword123!');
    await page.getByLabel(/i agree to the terms of service/i).check();
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByRole('heading', { name: /simulation engine/i })).toBeVisible();
    await page.getByRole('button', { name: /save settings/i }).click();
    await expect(page.getByText(/settings saved/i)).toBeVisible();

    await page.goto('/play?preset=india-china-lac');
    // A first-time player sees the content notice before the hub.
    const briefing = page.getByRole('dialog', { name: /welcome, commander/i });
    await expect(briefing).toBeVisible();
    await briefing.getByRole('button', { name: /i understand/i }).click();
    await briefing.getByRole('button', { name: /skip wizard/i }).click();
    await expect(briefing).toBeHidden();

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

    await page.getByRole('button', { name: /verify the withdrawal/i }).click();
    await enterTheater(page);

    await expect(page.getByText('After-action report', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Cited escalation ladder trajectory')).toContainText('T6: 14/16');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: /copy link/i }).click();

    await page.goto(`/my-wars/replay/${SESSION_ID}`);
    await expect(page.getByRole('heading', { name: 'India-China curated crisis' })).toBeVisible();
    await page.getByRole('button', { name: /branch from here/i }).click();
    await expect(page.getByRole('heading', { name: 'Timeline branched' })).toBeVisible();
    await expect(page).toHaveURL(/\/play\?session=branch-session/);
    assertNoUnexpectedApiCalls();
  });
});
