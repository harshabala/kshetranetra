# KshetraNetra — Unit Cost Model

Estimated per-unit costs for wargame AI spend. Use these to reason about daily caps and viral-spike exposure.

## Assumptions

| Unit | Typical provider | Est. cost (USD) | Notes |
|------|------------------|-----------------|-------|
| **LLM turn** (start / decide) | Claude Sonnet / GPT-4o | **$0.02–$0.06** | One game-master call (~2–6k tokens in+out). Retries add marginal cost. |
| **LLM turn** | Gemini Flash / OpenRouter free | **$0.00–$0.01** | Free-tier or subsidized models. |
| **Image gen** (1 scene slot) | OpenAI `gpt-image-1` | **$0.04–$0.08** | 1024×576 hero/inset. |
| **Image gen** | Flux Schnell (fal/replicate) | **$0.01–$0.03** | Faster/cheaper; quality varies. |
| **Video recap** (full reel) | fal minimax | **~$0.06/clip** | Up to `VIDEO_MAX_CLIPS` (default 8) per recap. |
| **Video recap** | Veo / Sora | **$0.12–$0.20/clip** | Higher quality; fal fallback when unavailable. |

Backend logging uses conservative midpoints in `usage_limits.py`:

- LLM turn: **$0.03**
- Image gen: **$0.04**
- Video recap (job): **$0.50** (≈ 8 clips × $0.06)

## Default daily caps (per user, UTC day)

| Env var | Default | Max est. spend @ midpoints |
|---------|---------|----------------------------|
| `DAILY_LLM_TURNS_PER_USER` | 200 | ~$6.00 |
| `DAILY_IMAGE_GENS_PER_USER` | 20 | ~$0.80 |
| `VIDEO_MAX_PER_USER_PER_DAY` (`DAILY_VIDEO_GENS_PER_USER`) | 3 | ~$1.50 |
| **Combined ceiling** | — | **~$8.30 / user / day** |

A single abusive account cannot exceed these bounds. At 1,000 active users all hitting caps (unlikely), worst-case daily AI spend is on the order of **~$8k**.

## Per-game cost (typical session)

Example: 12-turn wargame, 1 hero image per turn, optional recap on completion.

| Component | Count | Est. USD |
|-----------|-------|----------|
| LLM turns | 13 (start + 12 decides) | $0.39 |
| Images | 13 billed gens (mock/cache free) | $0.52 |
| Video recap (opt-in) | 1 reel, 8 clips | $0.48 |
| **Total** | | **~$1.39** |

Session-level image cap (`IMAGE_MAX_PER_SESSION`, default 3) further limits spend per game regardless of turn count.

## Optional spend alerting

Set `DAILY_ESTIMATED_USD_CAP` (float, optional) to log a warning when a user's estimated daily total crosses the threshold. This does **not** block requests — hard blocks use the integer counters above.

```env
DAILY_ESTIMATED_USD_CAP=5.00
```

## Enforcement

- Counters persist in PostgreSQL table `user_daily_usage` (`user_id`, `usage_date`, `llm_turns`, `image_gens`, `video_gens`).
- Over-cap requests return **HTTP 429** with `Retry-After` (seconds until UTC midnight).
- Wargame WebSocket decide path returns `error_kind: rate_limited` with `retry_after`.

See also: [LLM_SETUP.md](./LLM_SETUP.md#per-user-daily-cost-caps), [IMAGE_SETUP.md](./IMAGE_SETUP.md), [VIDEO_SETUP.md](./VIDEO_SETUP.md).