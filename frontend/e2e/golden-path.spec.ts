import { test, expect, type Page } from '@playwright/test';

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
  summary: 'An Indian BrahMos cruise missile accidentally enters Pakistan and lands near Mian Channu.',
  citations: [source],
};

function createScene(turn: number, outcome: 'stalemate' | null = null) {
  return {
    turn,
    sim_time: `Day 1, ${turn === 1 ? '1900' : '2200'} IST`,
    situation: outcome
      ? 'Crisis contained: Accidental BrahMos launch successfully de-escalated.'
      : 'Turn 1: An accidental BrahMos missile crossed into Pakistan and landed near Mian Channu.',
    map: {
      focus_region: 'Punjab / Line of Control',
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
    active_domains: ['diplomacy'],
    escalation_level: outcome ? 2 : 4,
    forces_status: {
      IND: { readiness: 85, losses: [], notable: 'Air alert' },
      PAK: { readiness: 85, losses: [], notable: 'PAF on alert' },
    },
    choices: outcome
      ? []
      : [
          {
            id: 'verify-launch',
            label: 'Verify the launch and notify Islamabad',
            domain: 'diplomacy',
            risk: 'low',
            description: 'Confirm telemetry and establish emergency contact.',
          },
        ],
    allow_freetext: false,
    outcome,
    score_delta: outcome ? 25 : 10,
    visuals: {
      loading_brief: {
        text: 'Errant Missile Briefing',
        image_prompt_hint: 'Accidental missile landing',
      },
      image_requests: [],
      image_status: {},
    },
    video_prompt: '',
    scenario_pack: { slug: 'errant-missile', version: 1 },
    trigger,
    ladder_state: {
      rung: outcome ? 2 : 4,
      label: outcome ? 'Formal protest and clarification' : 'Cross-border crisis',
      description: 'Accidental launch escalation sequence',
      allowed_domains: ['diplomacy', 'land', 'air'],
      off_ramps: ['Verify and communicate'],
      citations: [source],
    },
    red_commander_plan: {
      actor: 'Pakistan National Command Authority',
      mlcoa: { summary: 'Demand immediate technical explanation', domain: 'diplomacy', risk: 'low' },
      mdcoa: { summary: 'Retaliatory strike on forward air bases', domain: 'air', risk: 'high' },
      rationale: 'Worst-case interpretation risk',
    },
    analyst_note: {
      summary: 'Prompt official verification prevents misreading the accident as deliberate.',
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

async function installDeterministicGoldenPathApi(page: Page) {
  const scene1 = createScene(1, null);
  const scene2 = createScene(2, 'stalemate');
  let decided = false;
  let learningCheckSubmitted = false;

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
    await route.fulfill({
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
      contentType: 'application/json',
      body: JSON.stringify({ provider: 'mock', enabled: false }),
    }),
  );

  await page.route('**/api/osint/events**', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: [] }) }),
  );

  await page.route('**/api/nuclear', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.route('**/api/wargame/telemetry/summary', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ sessions_with_turns: 0, avg_llm_calls: 0 }),
    }),
  );

  await page.route('**/api/wargame/presets', (route) =>
    route.fulfill({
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
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        session_id: SESSION_ID,
        session: {
          id: SESSION_ID,
          user_id: 'agent-id',
          scenario_id: 'errant-missile',
          scenario_pack_slug: 'errant-missile',
          scenario_pack_version: 1,
          player_side: 'IND',
          status: 'active',
          is_tutorial: true,
          current_turn: 1,
          title: 'Errant Missile',
          outcome: null,
          final_score: null,
          created_at: '2026-09-08T00:00:00Z',
          updated_at: '2026-09-08T00:00:00Z',
        },
        turn: scene1,
      }),
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/decide/stream`, async (route) => {
    decided = true;
    await route.fulfill({
      contentType: 'text/event-stream',
      body: `event: complete\ndata: ${JSON.stringify({ scene: scene2 })}\n\n`,
    });
  });

  await page.route(`**/api/wargame/${SESSION_ID}/turns`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        session_id: SESSION_ID,
        turns: [
          {
            id: 'turn-1',
            session_id: SESSION_ID,
            turn_number: 1,
            scene: scene1,
            player_decision: 'Verify the launch and notify Islamabad',
            resolved_state: {
              scenario_title: 'Errant Missile',
              cumulative_score: 25,
              decisive_factors: ['Credible communication', 'Immediate verification'],
            },
            created_at: '2026-09-08T00:00:00Z',
          },
        ],
      }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        session: {
          id: SESSION_ID,
          user_id: 'agent-id',
          scenario_id: 'errant-missile',
          scenario_pack_slug: 'errant-missile',
          scenario_pack_version: 1,
          player_side: 'IND',
          status: decided ? 'complete' : 'active',
          is_tutorial: true,
          current_turn: decided ? 2 : 1,
          title: 'Errant Missile',
          outcome: decided ? 'stalemate' : null,
          final_score: decided ? 25 : null,
          created_at: '2026-09-08T00:00:00Z',
          updated_at: '2026-09-08T00:00:00Z',
        },
        current_turn: decided ? scene2 : scene1,
        resolved_state: {
          scenario_title: 'Errant Missile',
          cumulative_score: 25,
          decisive_factors: ['Credible communication', 'Immediate verification'],
        },
      }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}/learning-check`, async (route) => {
    if (route.request().method() === 'POST') {
      learningCheckSubmitted = true;
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          submitted: true,
          selected_answer_id: 'verify-and-communicate',
          correct: true,
          feedback:
            'Correct. Verification and timely communication reduce uncertainty before forces act on worst-case assumptions.',
          takeaway:
            'In an accidental crisis, verification and credible communication can interrupt the path from uncertainty to escalation.',
          reflection: null,
        }),
      });
    } else {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          available: true,
          submitted: learningCheckSubmitted,
          selected_answer_id: learningCheckSubmitted ? 'verify-and-communicate' : null,
          correct: learningCheckSubmitted ? true : null,
          feedback: learningCheckSubmitted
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
        }),
      });
    }
  });

  await page.route('**/api/wargame/sessions', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        sessions: [
          {
            id: SESSION_ID,
            title: 'Errant Missile',
            scenario_title: 'Errant Missile',
            player_side: 'IND',
            status: 'complete',
            current_turn: 2,
            parent_session_id: null,
            branch_from_turn_id: null,
            share_token: null,
            created_at: '2026-09-08T00:00:00Z',
            updated_at: '2026-09-08T00:00:00Z',
          },
        ],
      }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}/share`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ share_url: '/shared/wargame/golden-share' }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}/images/status*`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ session_id: SESSION_ID, turn: 1, image_status: {} }),
    }),
  );

  await page.route(`**/api/wargame/${SESSION_ID}/recap/*`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ status: 'idle', estimated_usd: 0, clips: 0 }),
    }),
  );

  await page.route('**/api/wargame/*/image/**', (route) => route.fulfill({ status: 204 }));
}

test.describe('Golden Path E2E', () => {
  test('User can login, play a scenario, make a decision, and share the session', async ({
    page,
  }) => {
    await installDeterministicGoldenPathApi(page);

    // 1. Login to the application
    await page.goto('/login');
    await page.fill('input[type="email"]', 'agent@defense.gov');
    await page.fill('input[type="password"]', 'password');
    await page.click('button:has-text("Sign in")');

    // Wait for redirect to finish
    await expect(page).not.toHaveURL(/login/);

    // 2. Select a scenario
    await page.goto('/play');

    // Wait for the scenario selection (WargameHub) and Start button to be ready
    const startWarButton = page.getByRole('button', { name: /Start war/i });
    await expect(startWarButton).toBeVisible({ timeout: 15000 });

    // 3. Start the game/simulation
    await startWarButton.click();

    // The theater should open. Wait for situation panel or tactical map.
    const situationPanel = page.locator('[data-tutorial="situation"]');
    await expect(situationPanel).toBeVisible({ timeout: 30000 });

    // 4. Make a turn decision
    const firstChoice = page.locator('.wargame-choice-btn').first();
    await expect(firstChoice).toBeVisible({ timeout: 15000 });
    await firstChoice.click();

    // The game should enter the 'resolving' phase.
    const resolvingOverlay = page.getByRole('status', { name: /Executing orders/i });
    if (await resolvingOverlay.isVisible()) {
      await expect(resolvingOverlay).toBeHidden({ timeout: 45000 });
    }

    // 5. Verify escalation or consequences are visible
    const escalationMeter = page.locator('[data-tutorial="escalation"]');
    await expect(escalationMeter).toBeVisible();

    // 6. Verify After Action Report and Learning Check
    const aarHeading = page.locator('#aar-heading');
    await expect(aarHeading).toBeVisible({ timeout: 15000 });

    // Learning check interaction per handoff plan
    await page.getByRole('radio', { name: /Verify the launch/i }).check();
    await page.getByRole('button', { name: 'Check my understanding' }).click();
    await expect(page.getByRole('status')).toContainText('Correct');
    await expect(page.getByText(/verification and credible communication/i)).toBeVisible();

    // 7. Execute share flow
    await page.goto(`/my-wars/replay/${SESSION_ID}`);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const shareButton = page.getByRole('button', { name: /Share replay/i });
    await expect(shareButton).toBeVisible({ timeout: 15000 });
    await shareButton.click();

    // Verify toast notification appeared
    await expect(page.getByText(/Share link copied/i).first()).toBeVisible({ timeout: 5000 });
  });
});
