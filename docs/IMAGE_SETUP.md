# Wargame Image Generation Setup

Phase 4 adds provider-agnostic scene imagery for turn-based wargame play. Images are generated asynchronously after each turn and served from the API.

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `IMAGE_PROVIDER` | `mock` | `mock`, `openai`, `imagen`, `flux`, or `replicate` |
| `IMAGE_API_KEY` | _(empty)_ | API key for the selected provider (`openai` today) |
| `IMAGE_MAX_PER_SESSION` | `3` | Per-session image budget guard |

### Recommended local / CI

```env
IMAGE_PROVIDER=mock
IMAGE_MAX_PER_SESSION=3
```

`mock` writes a lightweight placeholder PNG — no external API calls, safe for CI.

### OpenAI Images

```env
IMAGE_PROVIDER=openai
IMAGE_API_KEY=sk-...
```

Uses the OpenAI Images API (`gpt-image-1`). Costs apply per image.

### Future providers

`imagen`, `flux`, and `replicate` are stubbed hooks in `backend/app/services/image_gen.py`. They raise `NotImplementedError` until wired.

## How prompts are built

1. The game master emits `scene.visuals.image_requests[]` with `{slot, type, prompt_hint}`.
2. The backend loads `backend/app/prompts/image/{type}.md` via `load_prompt()`.
3. `expand_image_prompt()` combines template context, theater, sim time, and situation into a single generation prompt.
4. Identical prompts are deduplicated via SHA-256 hash cache (`backend/data/generated/_prompt_cache.json`).

## Storage & API

- Files: `backend/data/generated/{session_id}/{turn}_{slot}.png`
- Status sidecar: `backend/data/generated/{session_id}/status.json`
- Serve image: `GET /api/wargame/{session_id}/image/{turn}/{slot}` (JWT required)
- Poll status: `GET /api/wargame/{session_id}/images/status?turn={turn}`

Turn responses include `visuals.image_status` with each slot marked `pending` immediately; background jobs flip slots to `ready` when files exist.

## Background jobs

Image generation uses FastAPI `BackgroundTasks` (in-process, single-worker). Jobs are lost on server restart. For production, migrate to a durable queue (Celery/RQ). **Turn resolution is never blocked** — the API returns the scene immediately while images generate asynchronously.

## Frontend

`SceneImagery.tsx` polls image status and fetches authenticated image blobs for display in `WargameShell`.

## Testing

```bash
cd backend
pytest tests/test_image_gen.py tests/test_wargame.py -q
```

Tests use the `mock` provider only — no real image API calls in CI.