# Private-Beta Learning Loop Design

## Goal

Make the first KshetraNetra session teach a casual strategy learner one clear cause-and-effect principle about conflict escalation, then measure whether they understood it without introducing third-party analytics.

## Scope

This design applies only to the Errant Missile tutorial and its after-action report. It includes migrating Errant Missile from its current legacy preset into the first curated scenario pack so its tutorial, citations, learning content, and replay contract are versioned together. It does not add free-text scenario launch, a general analytics platform, additional scenario packs, or public social sharing changes.

## First-session experience

The Play hub will present the tutorial as a bounded lesson rather than an open-ended simulation:

> Learn how miscalculation, signaling, and restraint shape escalation in three decisions.

The existing Errant Missile tutorial remains the selected scenario, now backed by a published `errant-missile` scenario pack. A compact progress indicator states that the learner will make three decisions and receive a debrief. Existing tutorial overlays continue to introduce the situation, map, decisions, escalation meter, and turn log.

## Learning check

After the tutorial reaches an after-action report, the report displays a required, scenario-specific multiple-choice question. The question asks the learner to identify the decision or dynamic that most changed escalation. It has one authored correct answer and concise feedback for every answer; an incorrect answer is explained supportively and never blocks the report, replay, sharing, or starting another war.

After the answer is submitted, the report displays an optional free-text reflection prompt: “What changed the crisis most?” The field can be skipped. The report then includes a concise "What you learned" takeaway grounded in the selected answer, the adjudicated outcome, and the existing decisive factors and cited ladder trajectory.

The check is rendered only for sessions launched in tutorial mode, has one submission per session, survives page refresh after submission, and does not appear on public shared reports.

## Data and API

Persist a `wargame_learning_checks` record tied to the existing game session and owner. The record contains the session UUID, selected answer ID, correctness, optional reflection (bounded length), submitted timestamp, and scenario/pack version recorded at submission. It contains no IP address, browser fingerprint, third-party identifier, or free-form telemetry beyond the voluntary reflection.

The backend exposes:

- An authenticated endpoint for the session owner to submit or retrieve the learning check.
- An admin-only aggregate endpoint with per-scenario counts: tutorial starts, submitted checks, correct checks, completion rate, comprehension rate, and reflection count. It returns no individual reflections.

The submit endpoint validates that the session belongs to the caller, is a tutorial session, is complete, and has an authored question for its curated scenario. It is idempotent: retrying the same payload returns the saved response; a conflicting second answer returns a clear validation error.

## Authored content boundary

Learning-check content belongs with the curated scenario pack rather than an LLM prompt. The new Errant Missile pack declares the cited trigger, bounded escalation overlay, launch sides, question, answer IDs and labels, correct answer ID, supportive feedback per answer, and takeaway. Pack validation requires unique answer IDs, at least two answers, a valid correct answer, non-empty feedback, and a non-empty takeaway.

Legacy or uncurated sessions have no learning-check contract and retain the current AAR unchanged.

## UI and accessibility

The learning check uses native radio controls within a labelled fieldset, an explicit submit action, visible loading/error/retry states, and an `aria-live` feedback region. Keyboard users can complete it without a pointer. The optional reflection uses a labelled textarea with a character limit and explicit skip action. The result does not use colour alone to convey correctness.

## Measurement

Private-beta success is evaluated from the admin aggregate, not a third-party analytics tool:

- Tutorial completion rate: completed tutorial sessions / tutorial sessions started.
- Learning-check completion rate: submitted learning checks / completed tutorial sessions.
- Comprehension rate: correct learning checks / submitted learning checks.
- Reflection rate: non-empty reflections / submitted learning checks.

The initial question is not a product gate. Results are used to refine tutorial copy, decision explanation, and authored questions after observed beta sessions.

## Error handling

If the learning-check request fails, preserve the chosen answer and reflection locally in component state, show a retry action, and leave all existing AAR actions usable. If authored learning content is unavailable, omit the check and retain the normal AAR. The backend must never infer correctness from a client-supplied boolean.

## Testing

Backend coverage verifies ownership, tutorial/completion guards, authored-answer validation, idempotency, conflicting submissions, aggregation, and no individual reflection exposure from admin aggregates. Frontend coverage verifies tutorial-only rendering, accessible radio interaction, retry/error state, feedback and takeaway rendering, and the optional reflection path. The curated tutorial E2E path submits the correct answer and verifies that the AAR remains usable.
