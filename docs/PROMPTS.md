# KshetraNetra Prompt & Context System

Centralized, versioned LLM prompt templates for scenario parsing, simulation steps, research chat, wargame adjudication, image generation, and narration style guides.

---

## Overview

All prompts live under `backend/app/prompts/`. Services load templates through `load_prompt()` instead of embedding long strings in Python modules. This keeps prompts editable by non-engineers, reviewable in PRs, and consistent across features.

The **context file** (`context/world_knowledge.md`) defines global framing: seed-data usage, escalation rules, tone, and the "this is a game, not a forecast" contract. Wargame flows compose it with turn-specific seed excerpts at runtime.

---

## Directory Layout

```
backend/app/prompts/
├── __init__.py              # load_prompt() helper
├── context/
│   └── world_knowledge.md   # Always-present game-master framing
├── game_master/
│   ├── system.md            # Persona + Scene JSON output contract
│   ├── opening.md           # Turn 1 from scenario + player side
│   └── resolve_turn.md      # Player decision + enemy AI adjudication
├── scenario/
│   └── parse.md             # Natural-language scenario → structured JSON
├── simulation/
│   └── step.md              # Time-step simulation engine system prompt
├── research/
│   └── chat.md              # In-simulation Q&A and fork suggestions
├── image/
│   ├── map_brief.md         # Diagrammatic theater map
│   ├── combat_moment.md     # Action beat illustration
│   ├── satellite.md         # ISR / satellite frame
│   ├── nuclear.md           # Escalation briefing visual
│   ├── newsroom.md          # News-ticker style frame
│   └── mission_loading.md   # Turn-loading cinematic
├── narration/
│   ├── situation_narration.md
│   ├── aar_narrative.md
│   └── ticker_lines.md
└── _samples/
    └── hello.md             # Unit-test fixture only (not production)
```

---

## `load_prompt()` Usage

```python
from app.prompts import load_prompt

# Static system prompt (no variables)
system = load_prompt("scenario/parse")

# Parameterized template — unknown {keys} are left intact
prompt = load_prompt(
    "game_master/opening",
    scenario_title="Taiwan Strait Crisis",
    player_side="TWN",
    player_side_name="Taiwan",
    scenario_config_json='{"conflict_type": "naval_standoff"}',
    trigger_event="PLA exercises cross the median line",
    belligerents_summary="CHN vs TWN",
    primary_theaters="Taiwan Strait",
    time_horizon_days="30",
    world_context=seed_excerpt,
)
```

### Resolution rules

| Behavior | Detail |
|----------|--------|
| **Name → file** | `scenario/parse` resolves to `scenario/parse.md` (or `.txt`) |
| **Safe substitution** | `str.format_map` with a custom dict: missing keys stay as `{key}` |
| **Invalid names** | Empty, `..`, or missing files raise `PromptNotFoundError` |
| **Extensions** | `.md` preferred; `.txt` supported |

---

## Service Integration

| Service | Template | Role |
|---------|----------|------|
| `ScenarioParser` | `scenario/parse` | Extract countries, theaters, conflict type from user prompt |
| `SimulationRunner` | `simulation/step` | Generate per-step events and state updates |
| `ResearchAgent` | `research/chat` | Answer player questions; optional fork scenarios |
| `WargameMaster` (Phase 1+) | `game_master/*` + `context/world_knowledge` | Turn-based adjudication |
| Image pipeline (Phase 4+) | `image/*` | Expand `prompt_hint` into full image-gen prompts |

User-facing **context messages** (world state JSON, recent events, operator profile) are still assembled in Python; only the **system prompt** is templated for the legacy simulation services.

---

## Variable Conventions

- Use `{snake_case}` placeholders in templates that the backend fills at runtime.
- Document required variables in the template header or a "Session Placeholders" section (see `game_master/system.md`).
- Pass JSON blobs as pre-serialized strings (`scenario_config_json`, `prior_scene_json`).
- ISO country codes: alpha-3 (`IND`, `CHN`, `PAK`, `TWN`).
- Narration style guides (`narration/*`) list reference variables at the bottom; they are style docs, not always substituted wholesale.

---

## Tuning & Editing

1. **Edit the `.md` file** under `backend/app/prompts/` — no Python redeploy logic required beyond container restart if hot-reload is off.
2. **Keep JSON contracts stable** — downstream parsers validate LLM output; changing required keys needs matching schema/test updates.
3. **Run prompt tests** after edits:
   ```bash
   docker exec kshetranetra-backend-1 python -m pytest tests/test_prompts.py -q
   ```
4. **Token budget** — `world_context` and history summaries are trimmed in services (`wargame_context.py`, simulation context builders). Keep templates concise; push data into injected variables.
5. **Tone** — `context/world_knowledge.md` is the source of truth for escalation caps, fog-of-war, and "game not forecast" language. Align new prompts with it.

---

## Testing

`backend/tests/test_prompts.py` verifies:

- Every production template loads without error
- Static prompts (`scenario/parse`, `simulation/step`, `research/chat`) have no `{placeholders}`
- Key parameterized templates contain documented placeholders
- Fixture-driven templates resolve all placeholders when called with test data

Add new production templates to the discovery path (any `.md` outside `_samples/`) and, if parameterized, extend `PROMPT_FIXTURES` and/or `EXPECTED_PLACEHOLDERS` in the test file.

---

## Adding a New Prompt

1. Create `backend/app/prompts/<category>/<name>.md`.
2. Use `{var}` only for values the caller will inject.
3. Load from the service: `load_prompt("<category>/<name>", **kwargs)`.
4. Add fixtures to `test_prompts.py` if the template has placeholders.
5. Document the template in this file and, if user-facing, in `docs/WARGAME_MASTER_PLAN.md` phase notes.

---

## Related Docs

- `docs/WARGAME_MASTER_PLAN.md` — Phase 0 task list and Scene schema
- `docs/LLM_SETUP.md` — Provider configuration and runtime config
- `docs/ARCHITECTURE.md` — How LLM adapters and services fit together