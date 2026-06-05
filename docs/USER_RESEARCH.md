# User research loop — time to first successful simulation

Run **5 analyst sessions** (30–45 min each) and record metrics below.

## Protocol

1. Fresh account (or cleared `localStorage` + new register).
2. Complete `/onboarding` (account → engine check → War Room).
3. Task: launch one simulation from natural language through **at least one simulation event** on the map.
4. Stop timer at first successful event (not merely scenario created).

## Metrics (per session)

| # | Analyst | Engine configured? | Time to sign-in (s) | Time to first event (s) | Blockers |
|---|---------|-------------------|----------------------|--------------------------|----------|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

## Success criteria (MVP)

- Median time-to-first-event **< 8 minutes** with LLM key configured.
- **0** auth/tenant leaks during session (verify scenarios list is scoped).
- At least **4/5** sessions complete without engineer assistance.

## Post-session

- File issues for any step > 2 minutes without progress.
- Update `docs/HANDOFF.md` with findings.