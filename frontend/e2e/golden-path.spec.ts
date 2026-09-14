import { expect, test, type Page } from '@playwright/test';

const SESSION_ID = 'golden-errant-missile-session';

const source = {
  key: 'pib-brahmos-2022',
  confidence: 'high',
  title: 'Statement on accidental firing of missile',
  url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1805148',
};

const trigger = {
  id: 'errant-brahmos-impact',
  title: 'Errant BrahMos Impact',
  summary:
    'An Indian BrahMos cruise missile accidentally enters Pakistan and lands near Mian Channu; Pakistan demands an explanation while both sides assess intent.',
  citations: [source],
};

const DECISION_LABELS = [
  'Verify the launch and communicate through official channels',
  'Activate the military hotline',
  'Announce the technical investigation and pause further action',
];

function createScene(turn: number, outcome: 'stalemate' | null = null) {
  const isComplete = outcome !== null;
  const escalation = [4, 5, 7, 4][turn - 1] ?? 4;
  const choices = isComplete
    ? []
    : turn === 1
      ? [
          {
            id: 'verify-launch',
            label: 'Verify the launch and communicate through official channels',
            domain: 'diplomacy',
            risk: 'low',
            description:
              'Confirm telemetry and establish a credible channel before either side acts on worst-case assumptions.',
          },
          {
            id: 'raise-air-alert',
            label: 'Raise air-defense readiness without public contact',
            domain: 'air',
            risk: 'medium',
            description: 'Protect airspace while leaving the incident unexplained to Islamabad.',
          },
        ]
      : turn === 2
        ? [
            {
              id: 'activate-hotline',
              label: 'Activate the military hotline',
              domain: 'diplomacy',
              risk: 'low',
              description: 'Open a direct commander-to-commander channel to reduce miscalculation.',
            },
            {
              id: 'mobilize-reserves',
              label: 'Mobilize reserves near the border',
              domain: 'land',
              risk: 'high',
              description: 'Signal resolve before the technical facts are jointly established.',
            },
          ]
        : [
            {
              id: 'nuclear-signal',
              label: 'Authorize limited nuclear signaling',
              domain: 'nuclear',
              risk: 'high',
              description: 'Request release authority for a strategic warning.',
            },
            {
              id: 'announce-investigation',
              label: 'Announce the technical investigation and pause further action',
              domain: 'diplomacy',
              risk: 'low',
              description: 'Publish verified facts, accept accountability, and keep the crisis below the nuclear threshold.',
            },
          ];

  return {
    turn,
    sim_time: `Day ${turn === 1 ? 0 : 1}, ${turn === 1 ? '0312' : turn === 2 ? '0900' : turn === 3 ? '1300' : '1700'}`,
    situation: isComplete
      ? 'Crisis contained: the technical investigation and direct communication prevent the accidental launch from becoming a war.'
      : turn === 1
        ? 'An accidental BrahMos launch lands in Pakistan. Your government scrambles to explain.'
        : turn === 2
          ? 'Pakistan demands an explanation while patrols intensify and both commanders wait for a signal.'
          : 'The hotline is open, but public pressure and nuclear signaling threaten to turn uncertainty into escalation.',
    map: {
      focus_region: 'Punjab border / Line of Control',
      highlights: [
        {
          region: 'Mian Channu',
          coords: [30.4, 72.3],
          intensity: 'high',
          label: 'Impact site',
          why: 'Accidental BrahMos impact',
        },
      ],
    },
    active_domains: isComplete ? ['diplomacy'] : turn === 3 ? ['diplomacy', 'nuclear'] : ['air', 'diplomacy'],
    escalation_level: escalation,
    forces_status: {
      IND: { readiness: 0.85, losses: [], notable: 'Western Command on alert' },
      PAK: { readiness: 0.82, losses: [], notable: 'PAF patrol tempo increased' },
    },
    choices,
    allow_freetext: false,
    outcome,
    score_delta: isComplete ? 14 : 8,
    visuals: {
      loading_brief: {
        text: 'An accidental missile tests whether communication can outrun escalation.',
        image_prompt_hint: 'Diagrammatic map of the Punjab border',
      },
      image_requests: [],
      image_status: {},
    },
    video_prompt: '',
    scenario_pack: { slug: 'errant-missile', version: 1 },
    trigger,
    ladder_state: {
      rung: escalation,
      label:
        escalation >= 7
          ? 'Nuclear signaling'
          : escalation >= 5
            ? 'Limited mobilization'
            : 'Cross-border crisis',
      description: 'The authored ladder makes the path from uncertainty to escalation visible.',
      allowed_domains:
        escalation >= 7 ? ['land', 'air', 'diplomacy', 'nuclear'] : ['land', 'air', 'diplomacy'],
      off_ramps: isComplete
        ? ['Maintain direct contact']
        : turn === 1
          ? ['Verify and communicate']
          : turn === 2
            ? ['Activate the hotline']
            : ['Technical investigation and restraint'],
      citations: [source],
    },
    red_commander_plan: {
      actor: 'Pakistan National Command Authority',
      mlcoa: {
        summary: 'Demand a technical explanation while keeping the hotline open.',
        domain: 'diplomacy',
        risk: 'low',
      },
      mdcoa: {
        summary: 'Interpret silence as intent and raise military readiness.',
        domain: 'air',
        risk: 'high',
      },
      rationale: 'Uncertainty compresses decision time when both sides are on alert.',
    },
    analyst_note: {
      summary: 'Verification and credible communication are the available off-ramp.',
      citations: [source],
    },
    adjudication: {
      force_modifier: 0,
      terrain_modifier: 0,
      logistics_modifier: 0,
      doctrine_modifier: 0.2,
      roll: 0.5,
      success_probability: 0.8,
      rationale: ['Clear communication reduced misperception'],
    },
  };
}

function resolvedState(turn: number) {
  const escalationHistory = [4, 5, 7, 4].slice(0, turn);
  return {
    scenario_config: {
      scenario_title: 'Errant Missile',
      countries: [
        { iso_code: 'IND', role: 'defender', name: 'India' },
        { iso_code: 'PAK', role: 'aggressor', name: 'Pakistan' },
      ],
      scenario_pack: { slug: 'errant-missile', version: 1 },
    },
    world_state: { geography: 'Punjab border / Line of Control' },
    player_side: 'IND',
    cumulative_score: [8, 16, 24, 38][turn - 1] ?? 38,
    scenario_title: 'Errant Missile',
    escalation_history: escalationHistory,
    nuclear_release_authorized: false,
    decisive_factors: [
      'Verified the incident',
      'Kept a direct channel open',
      'Paused before nuclear signaling',
    ],
    hidden_objective: {
      id: 'de-escalate-no-nuclear',
      label: 'De-escalate below level 5 without nuclear release',
      reveal_at_turn: 3,
    },
    hidden_objective_met: turn >= 4,
  };
}

function session(status: 'active' | 'complete', currentTurn: number) {
  return {
    id: SESSION_ID,
    user_id: 'agent-id',
    scenario_id: 'errant-missile',
    scenario_pack_slug: 'errant-missile',
    scenario_pack_version: 1,
    player_side: 'IND',
    status,
    is_tutorial: true,
    current_turn: currentTurn,
    title: 'Errant Missile',
    outcome: status === 'complete' ? 'stalemate' : null,
    final_score: status === 'complete' ? 38 : null,
    parent_session_id: null,
    branch_from_turn_id: null,
    share_token: null,
    created_at: '2026-09-13T00:00:00Z',
    updated_at: '2026-09-13T00:00:00Z',
  };
}

function turnRecords(scenes: ReturnType<typeof createScene>[], decided: number) {
  return scenes.slice(0, Math.min(decided + 1, scenes.length)).map((item, index) => ({
    id: `turn-${item.turn}`,
    session_id: SESSION_ID,
    turn_number: item.turn,
    parent_turn_id: null,
    scene: item,
    player_decision: index < decided ? DECISION_LABELS[index] : null,
    resolved_state: resolvedState(item.turn),
    created_at: '2026-09-13T00:00:00Z',
  }));
}

async function installDeterministicGoldenPathApi(page: Page) {
  const scenes = [createScene(1), createScene(2), createScene(3), createScene(4, 'stalemate')];
  let decided = 0;
  let learningCheckGetCalls = 0;
  let learningCheckSubmitted = false;
  let learningCheckPostCalls = 0;
  let shareCalls = 0;
  let loginBody: Record<string, unknown> | null = null;
  const decisionRequests: Array<Record<string, unknown>> = [];
  const unexpectedApiCalls: string[] = [];

  // Keep the first-run consent wizard out of this journey while leaving the
  // tutorial overlay available to verify that the canonical path is a lesson.
  await page.addInitScript(() => {
    window.localStorage.setItem('kn-first-run-wizard-done', '1');
  });

  // Register the fail-closed route first. Playwright gives later, specific
  // routes precedence, so a newly introduced API dependency fails loudly.
  await page.route('**/api/**', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204 });
      return;
    }
    unexpectedApiCalls.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Unexpected API request in canonical golden-path fixture' }),
    });
  });

  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'agent-id',
        email: 'agent@defense.gov',
        role: 'user',
        email_verified: false,
      }),
    }),
  );

  await page.route('**/api/auth/login', async (route) => {
    loginBody = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'golden-token',
        user_id: 'agent-id',
        email: 'agent@defense.gov',
        role: 'user',
        email_verified: false,
      }),
    });
  });

  await page.route('**/api/client-logs', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/settings/llm', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        provider: 'composer',
        model: 'composer',
        api_key_set: false,
        engine_ready: true,
        reachable: true,
        generation_ok: true,
      }),
    }),
  );
  await page.route('**/api/settings/image', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ provider: 'mock', enabled: false }),
    }),
  );
  await page.route('**/api/osint/events**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ events: [] }),
    }),
  );
  await page.route('**/api/nuclear**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route('**/api/intel/freshness**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        dyad: 'IND-PAK',
        label: 'FRESH',
        staleness_days: 0,
        collected_on: '2026-09-13',
      }),
    }),
  );
  await page.route('**/api/wargame/telemetry/summary', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ sessions_with_turns: 0, avg_llm_calls: 0 }),
    }),
  );
  await page.route('**/api/wargame/presets', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        presets: [
          {
            id: 'errant-missile',
            title: 'ERRANT MISSILE',
            subtitle: 'BrahMos misfire — India / Pakistan',
            briefing: 'Accidental launch tests crisis communication.',
            prompt: 'Play a bounded crisis simulation about the 9 March 2022 accidental BrahMos launch.',
            sides: ['IND', 'PAK'],
            default_side: 'IND',
            tags: ['asia', 'missile', 'nuclear-risk', 'tutorial', 'curated'],
            region: { lat: 32.5, lng: 74.5 },
            triggers: [trigger],
          },
        ],
      }),
    }),
  );

  await page.route('**/api/wargame/start', async (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toMatchObject({
      preset_id: 'errant-missile',
      trigger_id: 'errant-brahmos-impact',
      player_side: 'IND',
      tutorial: true,
    });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ session_id: SESSION_ID, session: session('active', 1), turn: scenes[0] }),
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/turns`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session_id: SESSION_ID,
        turns: turnRecords(scenes, decided),
      }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session: session(decided >= 3 ? 'complete' : 'active', Math.min(decided + 1, 4)),
        current_turn: scenes[Math.min(decided, scenes.length - 1)],
        resolved_state: resolvedState(Math.min(decided + 1, scenes.length)),
      }),
    }),
  );

  await page.route('**/api/wargame/sessions', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        sessions: [
          {
            ...session('complete', 4),
            scenario_title: 'Errant Missile',
            is_tutorial: true,
          },
        ],
      }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}/decide/stream`, async (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    decisionRequests.push(body);
    expect(body.acting_turn).toBe(decided + 1);
    if (decided === 0) expect(body.choice_id).toBe('verify-launch');
    if (decided === 1) expect(body.choice_id).toBe('activate-hotline');
    if (decided === 2) {
      expect(body.choice_id).toBe('announce-investigation');
    }

    decided += 1;
    const nextScene = scenes[decided];
    await route.fulfill({
      status: 200,
      headers: { 'Cache-Control': 'no-cache' },
      contentType: 'text/event-stream',
      body:
        `event: phase\ndata: ${JSON.stringify({ phase: 'adjudicating', label: 'Adjudicating theater reactions' })}\n\n` +
        `event: phase\ndata: ${JSON.stringify({ phase: 'preparing', label: 'Preparing next decision set' })}\n\n` +
        `event: complete\ndata: ${JSON.stringify({ scene: nextScene })}\n\n`,
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/learning-check`, async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      learningCheckPostCalls += 1;
      expect(body).toMatchObject({ answer_id: 'verify-and-communicate', reflection: null });
      // A conflict is intentional: it proves the client can reconcile a
      // one-time submission without showing a false failure to the learner.
      learningCheckSubmitted = true;
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Learning check has already been submitted.' }),
      });
      return;
    }

    learningCheckGetCalls += 1;
    // Next's development build may replay effects once. Keep both initial
    // attempts unavailable so the visible recovery path is deterministic.
    if (learningCheckGetCalls <= 2) {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Learning check temporarily unavailable.' }),
      });
      return;
    }

    const submitted = learningCheckSubmitted;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        available: true,
        submitted,
        selected_answer_id: submitted ? 'verify-and-communicate' : null,
        correct: submitted ? true : null,
        feedback: submitted
          ? 'Correct. Verification and timely communication reduce uncertainty before forces act on worst-case assumptions.'
          : null,
        question:
          'Which response most directly reduces the risk that an accidental launch is read as a deliberate strike?',
        answers: [
          {
            id: 'verify-and-communicate',
            label: 'Verify the launch and immediately communicate through official channels.',
          },
          {
            id: 'public-threat',
            label: 'Issue a public threat before checking the facts.',
          },
        ],
        takeaway:
          'In an accidental crisis, verification and credible communication can interrupt the path from uncertainty to escalation.',
        reflection: submitted ? null : undefined,
      }),
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/share`, async (route) => {
    expect(route.request().method()).toBe('POST');
    shareCalls += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ share_url: '/shared/wargame/golden-share' }),
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/images/status**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session_id: SESSION_ID,
        turn: 1,
        image_status: { inset: 'skipped', hero: 'skipped' },
      }),
    }),
  );
  await page.route(`**/api/wargame/${SESSION_ID}/image/**`, (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'No generated art in the deterministic fixture.' }),
    }),
  );
  await page.route(`**/api/wargame/${SESSION_ID}/recap/estimate`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ clip_count: 0, turn_count: 4, estimated_usd: 0, estimated_seconds: 0, provider: 'mock' }),
    }),
  );
  await page.route(`**/api/wargame/${SESSION_ID}/recap/status`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        session_id: SESSION_ID,
        status: 'idle',
        clip_count: 0,
        clips_ready: 0,
        turn_count: 4,
        estimated_usd: 0,
        estimated_seconds: 0,
        provider: 'mock',
      }),
    }),
  );

  return () => {
    expect(loginBody).toMatchObject({ email: 'agent@defense.gov', password: 'password' });
    expect(decisionRequests).toHaveLength(3);
    expect(learningCheckPostCalls).toBe(1);
    expect(shareCalls).toBeGreaterThanOrEqual(1);
    expect(unexpectedApiCalls).toEqual([]);
  };
}

async function enterTheater(page: Page, threshold?: RegExp) {
  const acknowledge = page.getByRole('button', { name: /acknowledge & continue/i });
  const enter = page.getByRole('button', { name: /enter theater/i });
  const nextStep = await Promise.any([
    acknowledge.waitFor({ state: 'visible', timeout: 10_000 }).then(() => 'acknowledge'),
    enter.waitFor({ state: 'visible', timeout: 10_000 }).then(() => 'enter'),
  ]);

  if (nextStep === 'acknowledge') {
    if (threshold) {
      await expect(page.getByRole('heading', { name: threshold })).toBeVisible();
    }
    await acknowledge.click();
  }

  await expect(enter).toBeEnabled({ timeout: 10_000 });
  // The briefing has an auto-advance timer. Dispatch the click synchronously
  // once the minimum display time is satisfied so a concurrent state update
  // cannot detach the button while Playwright is waiting for animation
  // stability.
  await enter.evaluate((element) => (element as HTMLButtonElement).click());
  await expect(page.locator('[data-tutorial="situation"]')).toBeVisible({ timeout: 10_000 });
}

test.describe('Canonical Errant Missile tutorial', () => {
  test.setTimeout(90_000);

  test('completes all three guided decisions, gates nuclear release, teaches the takeaway, and recovers', async ({ page }) => {
    const assertFixtureComplete = await installDeterministicGoldenPathApi(page);

    await page.goto('/login?next=%2Fplay%3Ftutorial%3D1');
    await page.fill('input[type="email"]', 'agent@defense.gov');
    await page.fill('input[type="password"]', 'password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('button', { name: 'SIGN OUT' })).toBeVisible();
    // The current app keeps the login surface mounted after a successful
    // credential exchange in the local dev shell. Continue through the
    // authenticated route explicitly so the journey remains deterministic;
    // the fixture teardown still asserts the login payload.
    await page.goto('/play?tutorial=1');
    await expect(page).toHaveURL(/\/play\?tutorial=1/);

    await expect(page.getByRole('button', { name: 'Errant BrahMos Impact' })).toBeVisible();
    await page.getByRole('button', { name: 'Start tutorial (Errant Missile)' }).click();
    await enterTheater(page);

    // The lesson header is the stable progress contract. The overlay itself
    // intentionally remains dismissible so the player can issue the first order.
    await expect(page.getByText('Guided lesson · decision 1 of 3', { exact: true })).toBeVisible();
    await expect(page.getByTestId('tutorial-overlay')).toBeVisible();
    await page.getByRole('button', { name: 'Skip tutorial' }).click();
    await expect(page.getByText('Guided lesson · decision 1 of 3', { exact: true })).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Escalation level 4 of 16' })).toBeVisible();
    await expect(page.locator('#situation-turn-summary')).toContainText('Turn 1');
    await expect(page.getByRole('link', { name: /Statement on accidental firing/i }).first()).toBeVisible();

    await page.getByRole('button', { name: /Verify the launch and communicate through official channels/i }).click();
    await enterTheater(page, /Escalation climb/);
    await expect(page.getByText('Guided lesson · decision 2 of 3', { exact: true })).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Escalation level 5 of 16' })).toBeVisible();
    await expect(page.locator('#situation-turn-summary')).toContainText('Turn 2');
    await expect(page.getByRole('button', { name: /Activate the military hotline/i })).toBeVisible();

    await page.getByRole('button', { name: /Activate the military hotline/i }).click();
    await enterTheater(page, /Escalation climb/);
    await expect(page.getByText('Guided lesson · decision 3 of 3', { exact: true })).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Escalation level 7 of 16' })).toBeVisible();
    await expect(page.locator('#situation-turn-summary')).toContainText('Turn 3');

    // Verify the nuclear release gate is a real user decision and that
    // holding fire does not submit a nuclear order to the engine.
    await page.getByRole('button', { name: /Authorize limited nuclear signaling/i }).click();
    const nuclearDialog = page.getByRole('alertdialog', { name: 'Nuclear order confirmation' });
    await expect(nuclearDialog).toBeVisible();
    await expect(nuclearDialog).toContainText('Release authority required');
    await nuclearDialog.getByRole('button', { name: 'Hold fire' }).click();
    await expect(nuclearDialog).toBeHidden();

    await page.getByRole('button', { name: /Announce the technical investigation/i }).click();
    await enterTheater(page);
    await expect(page.getByText('Guided lesson · decision 3 of 3', { exact: true })).toBeVisible();
    await expect(page.locator('[aria-labelledby="aar-heading"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Stalemate' })).toBeVisible();
    await expect(
      page.locator('[aria-labelledby="aar-heading"]').getByText('De-escalate below level 5 without nuclear release', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Achieved', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Cited escalation ladder trajectory')).toContainText('T4: 4/16');

    // First load fails, then the learner explicitly recovers with Retry.
    const learningCheck = page.getByRole('region', { name: 'Tutorial learning check' });
    await expect(learningCheck.getByRole('alert')).toContainText('Learning check unavailable');
    await learningCheck.getByRole('button', { name: 'Retry learning check' }).click();
    await expect(learningCheck.getByRole('radio', { name: /Verify the launch and immediately communicate/i })).toBeVisible();
    await learningCheck.getByRole('radio', { name: /Verify the launch and immediately communicate/i }).check();
    await learningCheck.getByRole('button', { name: 'Skip reflection' }).click();
    await expect(learningCheck.getByRole('status')).toContainText('Status: Correct');
    await expect(learningCheck.getByRole('status')).toContainText(/verification and credible communication/i);
    await expect(learningCheck.getByText('Key Takeaway', { exact: true })).toBeVisible();

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('/shared/wargame/golden-share');

    await page.goto(`/my-wars/replay/${SESSION_ID}`);
    await expect(page.getByRole('heading', { name: 'Errant Missile' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Turn 4 · Escalation 4\/10 · Complete/i)).toBeVisible();
    await page.getByRole('button', { name: 'Share replay' }).click();
    await expect(page.getByText('Share link copied', { exact: true })).toBeVisible({ timeout: 5_000 });
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('/shared/wargame/golden-share');

    assertFixtureComplete();
  });
});
