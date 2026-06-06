# KshetraNetra — LLM / Simulation Engine Setup

The core power of KshetraNetra is the **live LLM-driven simulation engine** (prompt → world state enrichment → step-by-step tactical simulation on the map with AI analyst chat + forking).

This requires a configured LLM provider via litellm.

## First-Run Checklist

1. Copy `.env.example` to `.env` and set `JWT_SECRET`, `DB_USER`, and `DB_PASSWORD`.
2. Choose an LLM provider below and set `LLM_PROVIDER`, `LLM_MODEL`, and `LLM_API_KEY` (except Ollama).
3. Restart the stack: `docker compose down && docker compose up --build`.
4. Open **Settings → Simulation Engine** (`/settings/llm`) and confirm:
   - **ENGINE READY** (or API key set for cloud providers)
   - Green **PROVIDER REACHABLE** dot from `GET /api/settings/llm`
5. Open **War Room** (`/war-room`), enter a scenario prompt, and confirm enrichment + simulation stream.
6. (Optional) Enable **Data Enrichment** env vars for World Bank metrics and ACLED conflict context.

## Recommended Setup (Best Experience)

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
```env
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash
LLM_API_KEY=AIza...
```

1. Get an API key from https://aistudio.google.com/apikey
2. Set the three variables above in `.env` or `docker-compose.yml` backend environment.
3. Restart the backend. The settings page (`/settings/llm`) shows a reachability dot — green means the Gemini API responded to a lightweight ping.

**Notes:**
- litellm resolves Gemini models with the `gemini/` prefix automatically (e.g. `gemini-2.0-flash` → `gemini/gemini-2.0-flash`).
- `gemini-2.0-flash` is fast and cost-effective; use `gemini-2.5-pro` for heavier reasoning if needed.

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
- **Gemini: PROVIDER UNREACHABLE** → Verify `LLM_API_KEY` at https://aistudio.google.com/apikey; ensure Generative Language API is enabled for the key; check backend logs for HTTP 403/401 from Google.
- **Gemini: model not found** → Use a current model id (e.g. `gemini-2.0-flash`); avoid bare Vertex model names without the `gemini/` prefix (handled automatically by the backend adapter).
- **Enrichment not running** → Confirm `ENABLE_EXTERNAL_ENRICHMENT=true` and restart; scheduler only starts on backend boot when the flag is set.
- **ACLED / World Bank stale** → Trigger admin refresh or wait for `ENRICHMENT_REFRESH_INTERVAL_HOURS`; check ingestion status on `/system/health`.

## Production / Team Notes

- Never commit real keys.
- For team environments, consider using a secrets manager or environment-specific `.env` files.
- The engine is provider-agnostic thanks to litellm — you can switch models without code changes.

---

Once your key is configured, the **War Room** becomes the true flagship experience of KshetraNetra: natural language → rich AI-enriched world state → live, forkable, exportable geopolitical simulation on a beautiful tactical map with an embedded AI analyst. 

This is what makes the product special.