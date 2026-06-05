# KshetraNetra — LLM / Simulation Engine Setup

The core power of KshetraNetra is the **live LLM-driven simulation engine** (prompt → world state enrichment → step-by-step tactical simulation on the map with AI analyst chat + forking).

This requires a configured LLM provider via litellm.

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

## Verifying the Engine is Working

1. Go to **War Room** (top item in the sidebar or prominent CTA on the landing page).

2. Enter a scenario prompt, e.g.:
   > India-China border escalation in Ladakh with Pakistan as a third front

3. You should see the cinematic **EnrichmentLoader** with real steps from the backend.

4. On the **Mission Briefing**, choose tempo/intensity and click **Begin Simulation Run**.

5. The live **Tactical Map** + **AI Analyst** chat should appear and stream real events.

If you see "CONFIGURE KEY", "SIM ENGINE: NO KEY", or errors about LLM connection, the key is missing or invalid.

## Current Status Indicator

The War Room top bar shows a small **SIM ENGINE** status in the upper right. This is a quick visual cue (you can enhance it further once your key is set).

## Troubleshooting

- **"JWT_SECRET required"** → Make sure `JWT_SECRET` is set in `.env` (the app refuses to start without it for security).
- **Database connection errors** → `DB_USER` and `DB_PASSWORD` must be set.
- **LLM timeouts or poor quality** → Use Claude Sonnet for best simulation reasoning. Smaller local models struggle with consistent structured JSON for the simulation loop.
- **No events appearing** → Check backend logs. The simulation runner calls the LLM on every step.

## Production / Team Notes

- Never commit real keys.
- For team environments, consider using a secrets manager or environment-specific `.env` files.
- The engine is provider-agnostic thanks to litellm — you can switch models without code changes.

---

Once your key is configured, the **War Room** becomes the true flagship experience of KshetraNetra: natural language → rich AI-enriched world state → live, forkable, exportable geopolitical simulation on a beautiful tactical map with an embedded AI analyst. 

This is what makes the product special.
