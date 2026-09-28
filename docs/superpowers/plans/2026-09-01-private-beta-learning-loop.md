# Private-Beta Learning Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert Errant Missile into a versioned curated tutorial and measure whether a completed tutorial taught its authored escalation principle.

**Architecture:** The published Errant Missile pack supplies the versioned lesson, cited trigger, escalation overlay, and learning-check content. A `GameSession.is_tutorial` flag makes tutorial status server-verifiable; one `WargameLearningCheck` row per completed tutorial persists a selected answer, server-computed correctness, and an optional reflection. Owner endpoints return the authored prompt and saved response; an admin endpoint exposes aggregate rates only.

**Tech Stack:** FastAPI, SQLAlchemy/Alembic, Pydantic v2, PostgreSQL JSONB, Next.js 15, TypeScript, Jest/React Testing Library, Playwright.

---

## File structure

- `backend/app/models/game_session.py` — add `is_tutorial` and the one-per-session learning-check model.
- `backend/alembic/versions/20260901_0001_wargame_learning_checks.py` — migrate the new session flag and learning-check table.
- `backend/app/schemas/wargame.py` — request/response and aggregate schemas.
- `backend/app/services/scenario_pack_runtime.py` — validate and resolve `learning_check` pack metadata.
- `backend/app/services/wargame_learning.py` — single authority for authored content lookup, completion guard, idempotent writes, and aggregate calculation.
- `backend/app/routers/wargame.py` / `backend/app/routers/admin.py` — owner and admin HTTP endpoints.
- `backend/app/seed/knowledge/errant-missile.json` — the first cited tutorial pack.
- `backend/app/seed/wargame_presets.json` — point Errant Missile at `errant-missile@1`.
- `frontend/src/lib/wargame.ts` / `frontend/src/lib/api.ts` — mirror API contracts and helpers.
- `frontend/src/components/wargame/LearningCheck.tsx` — accessible answer/reflection/feedback UI.
- `frontend/src/components/wargame/AfterActionReport.tsx` / `WargameShell.tsx` / `WargameHub.tsx` — tutorial promise, progress, and AAR integration.
- `frontend/src/app/admin/wargame-learning/page.tsx` — aggregate-only private-beta reporting.

### Task 1: Add curated Errant Missile learning content

**Files:**
- Create: `backend/app/seed/knowledge/errant-missile.json`
- Modify: `backend/app/seed/wargame_presets.json`
- Modify: `backend/app/services/scenario_pack_runtime.py`
- Test: `backend/tests/test_scenario_pack_authoring.py`
- Test: `backend/tests/test_scenario_pack_seed.py`

- [ ] **Step 1: Write failing validation and seed tests.**

```python
def test_pack_rejects_learning_check_with_unknown_correct_answer():
    metadata = _metadata()
    metadata["learning_check"] = {
        "question": "Which action reduced escalation?",
        "answers": [{"id": "restraint", "label": "Open a hotline", "feedback": "Correct."}],
        "correct_answer_id": "missing",
        "takeaway": "Communication can interrupt misperception.",
    }
    with pytest.raises(ScenarioPackError, match="correct_answer_id"):
        validate_pack_metadata(metadata)


def test_seeded_errant_missile_is_a_published_versioned_pack(db):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="errant-missile", version=1).one()
    assert pack.status == "published"
    assert pack.metadata_json["learning_check"]["correct_answer_id"] == "verify-and-communicate"
```

- [ ] **Step 2: Run the two tests and verify they fail because the learning-check contract and pack are absent.**

Run: `cd backend && pytest tests/test_scenario_pack_authoring.py::test_pack_rejects_learning_check_with_unknown_correct_answer tests/test_scenario_pack_seed.py::test_seeded_errant_missile_is_a_published_versioned_pack -q`

Expected: FAIL; validation accepts the malformed payload and no `errant-missile@1` pack exists.

- [ ] **Step 3: Implement the minimal metadata contract and authored pack.**

Add `learning_check` validation after constraints validation. Require a non-empty `question` (max 600), `answers` list of 2–4 objects with unique non-empty IDs, labels (max 240), feedback (max 600), a `correct_answer_id` contained in the IDs, and a non-empty `takeaway` (max 900). Preserve the object unchanged in metadata snapshots.

Create `errant-missile.json` using the established `ind-chn.json` schema: India/Pakistan launch sides, cited March 2022 sources, selected incident trigger, a bounded ladder, and:

```json
"learning_check": {
  "question": "Which response most directly reduces the risk that an accidental launch is read as a deliberate strike?",
  "answers": [
    {"id": "verify-and-communicate", "label": "Verify the launch and immediately communicate through official channels.", "feedback": "Correct. Verification and timely communication reduce uncertainty before forces act on worst-case assumptions."},
    {"id": "public-threat", "label": "Issue a public threat before checking the facts.", "feedback": "This can harden positions while uncertainty is still high."}
  ],
  "correct_answer_id": "verify-and-communicate",
  "takeaway": "In an accidental crisis, verification and credible communication can interrupt the path from uncertainty to escalation."
}
```

Replace only Errant Missile’s `scenario_config` with `"scenario_pack": {"slug": "errant-missile", "version": 1}` while retaining its title, briefing, sides, and context file.

- [ ] **Step 4: Run the focused pack suite.**

Run: `cd backend && pytest tests/test_scenario_pack_authoring.py tests/test_scenario_pack_seed.py tests/test_scenario_pack_trigger_selection.py -q`

Expected: PASS.

- [ ] **Step 5: Commit the authored pack contract.**

```bash
git add backend/app/seed/knowledge/errant-missile.json backend/app/seed/wargame_presets.json backend/app/services/scenario_pack_runtime.py backend/tests/test_scenario_pack_authoring.py backend/tests/test_scenario_pack_seed.py
git commit -m "feat: curate errant missile tutorial pack"
```

### Task 2: Persist server-verifiable tutorial learning checks

**Files:**
- Modify: `backend/app/models/game_session.py`
- Create: `backend/alembic/versions/20260901_0001_wargame_learning_checks.py`
- Modify: `backend/app/schemas/wargame.py`
- Create: `backend/app/services/wargame_learning.py`
- Test: `backend/tests/test_wargame_learning.py`

- [ ] **Step 1: Write failing service tests.**

```python
def test_submit_learning_check_marks_correctness_on_server(db, tutorial_session):
    result = submit_learning_check(db, tutorial_session, "verify-and-communicate", "Clear signals matter.")
    assert result.correct is True
    assert result.reflection == "Clear signals matter."


def test_conflicting_second_answer_is_rejected(db, tutorial_session):
    submit_learning_check(db, tutorial_session, "verify-and-communicate", None)
    with pytest.raises(LearningCheckConflictError):
        submit_learning_check(db, tutorial_session, "public-threat", None)
```

- [ ] **Step 2: Run the test file and verify it fails because the model and service do not exist.**

Run: `cd backend && pytest tests/test_wargame_learning.py -q`

Expected: FAIL during import with `ModuleNotFoundError` or missing symbols.

- [ ] **Step 3: Add schema, migration, and service.**

Add `GameSession.is_tutorial: bool` with `server_default=false`, non-null. Add `WargameLearningCheck` with UUID primary key, unique/indexed `session_id` FK `game_sessions.id` with `ondelete="CASCADE"`, `selected_answer_id` (160 chars), `is_correct` boolean, nullable `reflection` (2000 chars), `scenario_pack_slug` (128 chars), `scenario_pack_version` integer, and UTC `submitted_at`.

Create Alembic revision with down revision `20260716_0002`; add the boolean and table, unique constraint `uq_wargame_learning_checks_session`, and index `ix_wargame_learning_checks_pack` on pack slug/version; drop them in reverse order.

Define `LearningCheckPrompt`, `LearningCheckSubmitRequest`, `LearningCheckResponse`, and `WargameLearningAggregate` Pydantic schemas. `wargame_learning.py` must:

```python
def get_learning_prompt(session: GameSession) -> LearningCheckPrompt | None: ...
def submit_learning_check(db: Session, session: GameSession, answer_id: str, reflection: str | None) -> LearningCheckResponse: ...
def get_learning_aggregate(db: Session) -> list[WargameLearningAggregate]: ...
```

The service checks `is_tutorial`, `status == "completed"`, immutable pack ref, snapshot metadata `learning_check`, answer membership, and trims reflection; it computes correctness only from authored metadata. Same answer retry returns the existing row; different answer raises `LearningCheckConflictError`.

- [ ] **Step 4: Run the service tests and migration upgrade.**

Run: `cd backend && pytest tests/test_wargame_learning.py -q && alembic upgrade head`

Expected: PASS and migration completes.

- [ ] **Step 5: Commit persistence.**

```bash
git add backend/app/models/game_session.py backend/alembic/versions/20260901_0001_wargame_learning_checks.py backend/app/schemas/wargame.py backend/app/services/wargame_learning.py backend/tests/test_wargame_learning.py
git commit -m "feat: persist tutorial learning checks"
```

### Task 3: Expose owner and admin APIs without leaking reflections

**Files:**
- Modify: `backend/app/routers/wargame.py`
- Modify: `backend/app/routers/admin.py`
- Modify: `backend/app/schemas/wargame.py`
- Test: `backend/tests/test_wargame_learning.py`

- [ ] **Step 1: Add failing API tests.**

```python
def test_owner_can_submit_and_retrieve_completed_tutorial_check(client_db, completed_tutorial, auth_headers):
    submitted = client_db.post(f"/api/wargame/{completed_tutorial.id}/learning-check", headers=auth_headers, json={"answer_id": "verify-and-communicate", "reflection": "Signals lower uncertainty."})
    assert submitted.status_code == 200
    assert submitted.json()["correct"] is True
    assert client_db.get(f"/api/wargame/{completed_tutorial.id}/learning-check", headers=auth_headers).json()["submitted"] is True


def test_admin_aggregate_excludes_reflection_and_non_admin_is_forbidden(client_db, admin_headers, auth_headers):
    assert client_db.get("/api/admin/wargame-learning", headers=auth_headers).status_code == 403
    payload = client_db.get("/api/admin/wargame-learning", headers=admin_headers).json()
    assert "reflection" not in str(payload)
```

- [ ] **Step 2: Run the API tests and verify they fail with 404.**

Run: `cd backend && pytest tests/test_wargame_learning.py -q`

Expected: FAIL because the endpoints do not exist.

- [ ] **Step 3: Implement routes and tutorial launch propagation.**

Add `tutorial: bool = False` to `WargameStartRequest`; set `GameSession.is_tutorial=body.tutorial` in `start_wargame`. Add owner-protected `GET` and `POST /api/wargame/{session_id}/learning-check`, using `get_owned_game_session`. Return `404` for absent authored prompt, `409` for conflicting answers, and `422` for incomplete/non-tutorial sessions.

Add admin-protected `GET /api/admin/wargame-learning`; use the existing admin dependency pattern and return only aggregate counts/rates. Include tutorial starts, completed tutorials, submitted checks, correct checks, reflections, completion rate, learning-check completion rate, comprehension rate, and reflection rate. Use `0.0` for a zero denominator.

- [ ] **Step 4: Run route, auth, and regression tests.**

Run: `cd backend && pytest tests/test_wargame_learning.py tests/test_wargame_sessions.py tests/test_scenario_pack_trigger_selection.py -q`

Expected: PASS.

- [ ] **Step 5: Commit APIs.**

```bash
git add backend/app/routers/wargame.py backend/app/routers/admin.py backend/app/schemas/wargame.py backend/tests/test_wargame_learning.py
git commit -m "feat: expose private beta learning metrics"
```

### Task 4: Build the accessible lesson and AAR learning check

**Files:**
- Create: `frontend/src/components/wargame/LearningCheck.tsx`
- Modify: `frontend/src/lib/wargame.ts`
- Modify: `frontend/src/lib/api.ts`
- Modify: `frontend/src/components/wargame/WargameHub.tsx`
- Modify: `frontend/src/components/wargame/WargameShell.tsx`
- Modify: `frontend/src/components/wargame/AfterActionReport.tsx`
- Test: `frontend/src/components/wargame/__tests__/LearningCheck.test.tsx`
- Test: `frontend/src/app/play/__tests__/play-a11y.test.tsx`

- [ ] **Step 1: Write failing component tests.**

```tsx
it('submits an answer, announces supportive feedback, and keeps AAR actions available', async () => {
  render(<LearningCheck sessionId="session-1" prompt={prompt} />);
  await user.click(screen.getByRole('radio', { name: /verify the launch/i }));
  await user.click(screen.getByRole('button', { name: 'Check my understanding' }));
  expect(await screen.findByRole('status')).toHaveTextContent(/correct/i);
  expect(screen.getByText(prompt.takeaway)).toBeVisible();
});

it('shows retry without discarding a selected answer when submission fails', async () => {
  mockSubmit.mockRejectedValueOnce(new ApiError('Network error', 'NETWORK', 0));
  render(<LearningCheck sessionId="session-1" prompt={prompt} />);
  await user.click(screen.getByRole('radio', { name: /verify the launch/i }));
  await user.click(screen.getByRole('button', { name: 'Check my understanding' }));
  expect(await screen.findByRole('button', { name: 'Retry learning check' })).toBeVisible();
  expect(screen.getByRole('radio', { name: /verify the launch/i })).toBeChecked();
});
```

- [ ] **Step 2: Run the component test and verify it fails because `LearningCheck` does not exist.**

Run: `cd frontend && npm test -- LearningCheck.test.tsx --runInBand`

Expected: FAIL with module-not-found.

- [ ] **Step 3: Implement contracts and UI.**

Mirror the backend prompt/answer/response types in `lib/wargame.ts`; add `getWargameLearningCheck` and `submitWargameLearningCheck` in `lib/api.ts`. `LearningCheck` loads the prompt once, renders nothing for `available: false`, uses `<fieldset><legend>`, native radios, a labelled reflection textarea (`maxLength=2000`), explicit `Skip reflection` behavior, and an `aria-live="polite"` result region. Disable submission until an answer is selected. Preserve local form state across an error and expose `Retry learning check`.

Pass `tutorialMode` from `WargameShell` to `AfterActionReport`; pass it to `LearningCheck` only after a completed tutorial. Keep existing share/new-war/review actions outside and after the component so neither success nor error blocks them.

Update `WargameHub` copy to: `Learn how miscalculation, signaling, and restraint shape escalation in three decisions.` Add a text progress label in `WargameShell`: `Guided lesson · decision {Math.min(scene.turn, 3)} of 3`; hide it outside tutorial mode.

- [ ] **Step 4: Run frontend tests and typecheck.**

Run: `cd frontend && npm test -- LearningCheck.test.tsx play-a11y.test.tsx a11y-wargame.test.tsx --runInBand && npx tsc --noEmit`

Expected: PASS.

- [ ] **Step 5: Commit the learner UI.**

```bash
git add frontend/src/components/wargame/LearningCheck.tsx frontend/src/components/wargame/AfterActionReport.tsx frontend/src/components/wargame/WargameShell.tsx frontend/src/components/wargame/WargameHub.tsx frontend/src/lib/wargame.ts frontend/src/lib/api.ts frontend/src/components/wargame/__tests__/LearningCheck.test.tsx frontend/src/app/play/__tests__/play-a11y.test.tsx
git commit -m "feat: add tutorial learning check"
```

### Task 5: Add private-beta reporting and end-to-end coverage

**Files:**
- Create: `frontend/src/app/admin/wargame-learning/page.tsx`
- Modify: `frontend/src/app/admin/page.tsx`
- Modify: `frontend/e2e/golden-path.spec.ts`
- Test: `frontend/src/app/admin/wargame-learning/__tests__/page.test.tsx`
- Test: `backend/tests/test_wargame_learning.py`

- [ ] **Step 1: Write failing reporting and journey tests.**

```tsx
it('renders aggregate rates without individual reflections', async () => {
  render(<WargameLearningPage />);
  expect(await screen.findByText('Comprehension rate')).toBeVisible();
  expect(screen.queryByText(/Signals lower uncertainty/)).not.toBeInTheDocument();
});
```

Add to `golden-path.spec.ts` after the AAR assertion:

```ts
await page.getByRole('radio', { name: /Verify the launch/i }).check();
await page.getByRole('button', { name: 'Check my understanding' }).click();
await expect(page.getByRole('status')).toContainText('Correct');
await expect(page.getByText(/verification and credible communication/i)).toBeVisible();
```

- [ ] **Step 2: Run tests and verify they fail because the page and learning-check UI are absent.**

Run: `cd frontend && npm test -- wargame-learning/page.test.tsx --runInBand && npx playwright test e2e/golden-path.spec.ts`

Expected: unit test fails with module-not-found; E2E cannot find the learning radio.

- [ ] **Step 3: Implement the aggregate page.**

Create a server/client page following `admin/wargame-telemetry/page.tsx`, fetching `/api/admin/wargame-learning`. Display scenario/version, tutorial starts, completed, submitted, correct, reflections, and the four rates. Add a single admin dashboard link labelled `Learning outcomes`. Do not render individual session IDs, selected answers, or reflection text.

- [ ] **Step 4: Run the full relevant verification.**

Run: `cd backend && pytest tests/test_wargame_learning.py tests/test_scenario_pack_seed.py tests/test_scenario_pack_authoring.py -q && cd ../frontend && npm test -- LearningCheck.test.tsx wargame-learning/page.test.tsx play-a11y.test.tsx a11y-wargame.test.tsx --runInBand && npx tsc --noEmit && npx playwright test e2e/golden-path.spec.ts`

Expected: all commands pass.

- [ ] **Step 5: Update project status and commit the reporting slice.**

Add a dated `Private Beta Learning Loop` entry to `docs/STATUS.md` summarizing the curated Errant Missile tutorial, server-owned learning check, and aggregate-only reporting.

```bash
git add frontend/src/app/admin/wargame-learning/page.tsx frontend/src/app/admin/page.tsx frontend/src/app/admin/wargame-learning/__tests__/page.test.tsx frontend/e2e/golden-path.spec.ts docs/STATUS.md
git commit -m "feat: report private beta learning outcomes"
```

## Plan self-review

- **Spec coverage:** Task 1 converts Errant Missile into a cited, versioned curated pack. Tasks 2–3 add guarded persistence and aggregate-only measurement. Task 4 creates the bounded lesson framing, accessible check, feedback, reflection, and recovery. Task 5 supplies the admin readout, E2E coverage, and status update.
- **Scope:** No external analytics, public-report changes, free-text launch, or additional packs are included.
- **Consistency:** `learning_check`, `is_tutorial`, `WargameLearningCheck`, and the `errant-missile@1` pack reference are used consistently across data, API, frontend, and tests.
