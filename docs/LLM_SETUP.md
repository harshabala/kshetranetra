# KshetraNetra — LLM / Simulation Engine Setup

The core power of KshetraNetra is the **live LLM-driven simulation engine** (prompt → world state enrichment → step-by-step tactical simulation on the map with AI analyst chat + forking).

This requires a configured LLM provider via litellm.

## First-Run Checklist

1. Copy `.env.example` to `.env` and set `JWT_SECRET`, `DB_USER`, and `DB_PASSWORD`.
2. Choose an LLM provider below and set `LLM_PROVIDER`, `LLM_MODEL`, and `LLM_API_KEY` (or `GEMINI_API_KEY` for Gemini; Ollama needs no key).
3. Restart the stack: `docker compose down && docker compose up --build`.
4. Open **Settings → Simulation Engine** (`/settings/llm`) and confirm:
   - **ENGINE READY** (or API key set for cloud providers)
   - Green **PROVIDER REACHABLE** dot from `GET /api/settings/llm`
5. Open **War Room** (`/war-room`), enter a scenario prompt, and confirm enrichment + simulation stream.
6. (Optional) Enable **Data Enrichment** env vars for World Bank metrics and ACLED conflict context.

## Fastest Free Setup (Recommended) — OpenRouter

**One key unlocks 50+ free models. No billing, no per-provider signups.**

1. Get a free key at https://openrouter.ai/keys (takes ~30 seconds).
2. Either configure in the UI (**Settings → Simulation Engine → OpenRouter**, paste key, Save),
   or set it once server-side so the app boots ready for everyone:

```env
LLM_PROVIDER=openrouter
LLM_MODEL=meta-llama/llama-3.1-8b-instruct:free
OPENROUTER_API_KEY=sk-or-...
```

3. Switch between free models (Llama, Mistral, Gemma, Qwen, Phi-3) anytime — same key.
   Models ending in `:free` never bill.

**Provider-specific env keys** (set any once, app auto-detects the base URL):
`OPENROUTER_API_KEY`, `GROQ_API_KEY`, `NVIDIA_API_KEY`, `TOGETHER_API_KEY`,
`MISTRAL_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`.

> Note: every hosted provider requires its own API key — there is no keyless hosted
> inference. OpenRouter minimizes this to a single key for many models. For truly
> keyless operation, use **Ollama** (local) or the built-in **Composer Agent**.

## Recommended Setup (Best Quality)

**Use Anthropic Claude (recommended for quality and reliability):**

1. Get an API key from https://console.anthropic.com/

2. In your project root `.env` (or the one loaded by docker-compose):

```env
LLM_PROVIDER=anthropic
LLM_MODEL=claude-sonnet-4-20250514          # or claude-3-5-sonnet-20241022, etc.
LLM_API_KEY=sk-ant-api03-XXXXXXXXXXXXXXXX
```

3. Restart the backend (or the full stack):

```bash
docker compose down
docker compose up --build
```

## Alternative Providers

### OpenAI
```env
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o
LLM_API_KEY=sk-...
```

### Google Gemini

**Recommended:** Configure via the Settings UI (`/settings/llm`) — no restart needed.

1. Get an API key from https://aistudio.google.com/apikey
2. Open **Settings → Simulation Engine**, choose Gemini, paste the key, select a model, and click **Save settings**.
3. Use **Scan models** to see which models have free-tier quota for your key. Recommended: `gemini-2.5-flash` or `gemini-2.5-flash-lite`.

Alternatively, configure via environment variables (requires restart):

```env
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.5-flash
GEMINI_API_KEY=AIza...
```

**Notes:**
- Use `GEMINI_API_KEY` (not `LLM_API_KEY`) for Gemini — litellm reads it directly.
- `gemini-2.5-flash` is recommended; `gemini-2.0-flash` may have free-tier quota exhaustion (`limit: 0`).
- litellm resolves Gemini models with the `gemini/` prefix automatically — the backend handles this.
- If you see `ENGINE NOT READY` but `PROVIDER REACHABLE`, your key is valid but the selected model has no generation quota. Use **Scan models** in the UI to find an available model and click **Apply recommended**.

### Local (Ollama) — Fast but lower quality for complex simulation
```env
LLM_PROVIDER=ollama
LLM_MODEL=llama3.1
# No API key needed if Ollama is running locally on default port
```

Make sure Ollama is running and the model is pulled:
```bash
ollama pull llama3.1
```

## Data Enrichment

External enrichment feeds live World Bank country metrics and ACLED/GDELT conflict context into the simulation world-state builder. Disabled by default in older configs; enabled in `docker-compose.yml` for Phase 9.

```env
ENABLE_EXTERNAL_ENRICHMENT=true
ENABLE_COUNTRY_METRICS_REFRESH=true
ENABLE_CONFLICT_CONTEXT=true
CONFLICT_CONTEXT_SOURCE=acled
```

Optional additional context sources:

```env
ENABLE_NEWS_CONTEXT=true
NEWS_CONTEXT_MAX_ITEMS=5
NEWS_CONTEXT_LOOKBACK_DAYS=7
ENRICHMENT_REFRESH_INTERVAL_HOURS=24
```

**Adapters:**
- **World Bank** — `ENABLE_COUNTRY_METRICS_REFRESH=true` refreshes GDP, population, and related country metrics.
- **ACLED** — `ENABLE_CONFLICT_CONTEXT=true` with `CONFLICT_CONTEXT_SOURCE=acled` pulls conflict-event context (set `ACLED_BASE_URL` if using a custom proxy).

After enabling, restart the backend. Check **System Health** (`/system/health`) ingestion sample or **Admin** refresh endpoints. Admins can tail live backend logs on `/system/health` (Live Log panel).

## Verifying the Engine is Working

1. Go to **War Room** (top item in the sidebar or prominent CTA on the landing page).

2. Enter a scenario prompt, e.g.:
   > India-China border escalation in Ladakh with Pakistan as a third front

3. You should see the cinematic **EnrichmentLoader** with real steps from the backend.

4. On the **Mission Briefing**, choose tempo/intensity and click **Begin Simulation Run**.

5. The live **Tactical Map** + **AI Analyst** chat should appear and stream real events.

If you see "CONFIGURE KEY", "SIM ENGINE: NO KEY", or errors about LLM connection, the key is missing or invalid.

## Current Status Indicator

The War Room top bar shows a small **SIM ENGINE** status in the upper right. The **Simulation Engine** settings page (`/settings/llm`) shows API key status and a **provider reachability** dot from `GET /api/settings/llm` (`reachable`, `reachable_error`).

## Troubleshooting

- **"JWT_SECRET required"** → Make sure `JWT_SECRET` is set in `.env` (the app refuses to start without it for security).
- **Database connection errors** → `DB_USER` and `DB_PASSWORD` must be set.
- **LLM timeouts or poor quality** → Use Claude Sonnet for best simulation reasoning. Smaller local models struggle with consistent structured JSON for the simulation loop.
- **No events appearing** → Check backend logs. The simulation runner calls the LLM on every step.
- **Gemini: PROVIDER UNREACHABLE** → Verify `GEMINI_API_KEY` at https://aistudio.google.com/apikey; ensure Generative Language API is enabled for the key; check backend logs for HTTP 403/401 from Google.
- **Gemini: model not found / quota exhausted** → Use a supported model (`gemini-2.5-flash` or `gemini-2.5-flash-lite`); `gemini-2.0-flash` has `limit: 0` on the free tier. Use **Scan models** in Settings → Simulation Engine to auto-detect an available model.
- **Enrichment not running** → Confirm `ENABLE_EXTERNAL_ENRICHMENT=true` and restart; scheduler only starts on backend boot when the flag is set.
- **ACLED / World Bank stale** → Trigger admin refresh or wait for `ENRICHMENT_REFRESH_INTERVAL_HOURS`; check ingestion status on `/system/health`.

## Per-user daily cost caps

Wargame LLM turns, scene image generation, and video recaps are capped per user per UTC day to prevent runaway spend from abuse or bugs.

| Env var | Default | What it limits |
|---------|---------|----------------|
| `DAILY_LLM_TURNS_PER_USER` | 200 | Wargame `/start` and `/decide` (one count per turn) |
| `DAILY_IMAGE_GENS_PER_USER` | 20 | Billed image API calls (cache hits are free) |
| `VIDEO_MAX_PER_USER_PER_DAY` | 3 | Video recap jobs per user per day |
| `DAILY_ESTIMATED_USD_CAP` | *(unset)* | Optional — logs when estimated daily spend crosses threshold |

Over-limit API calls return **429 Too Many Requests** with a `Retry-After` header (seconds until UTC midnight). Counters are stored in the `user_daily_usage` table.

Estimated unit costs and worst-case daily exposure: **[UNIT_COST_MODEL.md](./UNIT_COST_MODEL.md)**.

```env
DAILY_LLM_TURNS_PER_USER=200
DAILY_IMAGE_GENS_PER_USER=20
VIDEO_MAX_PER_USER_PER_DAY=3
# DAILY_ESTIMATED_USD_CAP=8.00
```

## Production / Team Notes

- Never commit real keys.
- For team environments, consider using a secrets manager or environment-specific `.env` files.
- The engine is provider-agnostic thanks to litellm — you can switch models without code changes.

### Hosted deploy: env-only mode (`PERSIST_KEYS_TO_DISK`)

On production hosts (`ENVIRONMENT=production`), the backend **does not write or read API keys from disk** by default. Keys always come from environment variables (e.g. `OPENROUTER_API_KEY`, `GEMINI_API_KEY`). Non-key settings (provider, model) saved in the UI apply in-memory for the current process only.

| Variable | Effect |
|----------|--------|
| *(default in production)* | `persist_keys_to_disk=false` — skips writes to `backend/data/llm_runtime_config.json` and `backend/data/media_runtime_config.json` |
| `PERSIST_KEYS_TO_DISK=true` | Opt-in disk persistence (e.g. single-tenant VPS with a mounted volume) |
| `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, etc. | Preferred for Fly.io, Docker, and CI — keys load at boot without a JSON file |

**Recommended for hosted deploys:** set provider env vars in your platform secrets manager and omit `PERSIST_KEYS_TO_DISK`. Copy `backend/data/llm_runtime_config.example.json` locally if you need a dev template; the real `llm_runtime_config.json` is gitignored.

---

Once your key is configured, the **War Room** becomes the true flagship experience of KshetraNetra: natural language → rich AI-enriched world state → live, forkable, exportable geopolitical simulation on a beautiful tactical map with an embedded AI analyst. 

This is what makes the product special.