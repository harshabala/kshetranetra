# Wargame Cinematic Recap Setup

Phase 10 adds an opt-in **cinematic recap reel** for completed wars. Each turn's `scene.video_prompt` becomes a short broadcast-style clip; clips are stitched into a 30–60s MP4 served from the API.

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VIDEO_PROVIDER` | `mock` | `mock`, `veo`, `sora`, or `fal` |
| `VIDEO_API_KEY` | _(empty)_ | API key for the selected provider (future) |
| `VIDEO_MAX_CLIPS` | `8` | Max turns included in a single reel |
| `VIDEO_MAX_PER_USER_PER_DAY` | `3` | Per-user daily recap rate limit |

### Recommended local / CI

```env
VIDEO_PROVIDER=mock
VIDEO_MAX_CLIPS=8
VIDEO_MAX_PER_USER_PER_DAY=3
```

`mock` writes a minimal valid MP4 per clip — no external API calls, safe for CI.

### Future providers

`veo`, `sora`, and `fal` are stubbed hooks in `backend/app/services/video_gen.py`. They raise `NotImplementedError` until wired.

## How prompts are built

1. The game master emits `scene.video_prompt` each turn (broadcast-style one-liner).
2. On recap request, the backend loads `backend/app/prompts/video/recap_clip.md` via `load_prompt()`.
3. `expand_video_prompt()` combines template context, theater, sim time, and situation into a full clip prompt.
4. Clips are capped at `VIDEO_MAX_CLIPS` (most recent turns first in session order).

## Storage & API

- Clips: `backend/data/generated/{session_id}/clips/{turn}.mp4`
- Reel: `backend/data/generated/{session_id}/recap.mp4`
- Status: `backend/data/generated/{session_id}/recap_status.json`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/wargame/{id}/recap/estimate` | GET | Cost/time estimate (complete sessions only) |
| `/api/wargame/{id}/recap` | POST | Opt-in — queue background recap job |
| `/api/wargame/{id}/recap/status` | GET | Poll job status |
| `/api/wargame/{id}/recap/video` | GET | Download/play reel (JWT required) |

Recap generation is **opt-in** and runs in a FastAPI `BackgroundTasks` job after `POST /recap`. It never blocks the turn loop.

## Background jobs

Video recap generation uses FastAPI `BackgroundTasks` (in-process, single-worker). Jobs are lost on server restart. For production, migrate to a durable queue (Celery/RQ). **Turn resolution is never blocked** — recap clips generate asynchronously after opt-in.

## Stitching

If `ffmpeg` is on `PATH`, clips are concatenated with the concat demuxer. Otherwise the mock provider copies the first clip as the reel (CI-safe).

## Frontend

`WargameRecap.tsx` on the after-action report shows:

- Cost/time estimate before opt-in
- Explicit consent checkbox (rate limits + provider disclosure)
- Progress polling while clips generate
- Video player + download/share when ready
- In-app and desktop notifications when the reel is ready (if notifications are enabled)

## Telemetry

Per-session LLM, image, and video costs are logged to `backend/data/telemetry/wargame_sessions.jsonl` and surfaced in the admin UI at `/admin/wargame-telemetry`. LLM token counts are **estimated** (~500 tokens per call) unless the provider returns usage metadata in the completion response.

## Testing

```bash
cd backend
pytest tests/test_video_gen.py tests/test_wargame.py -q
```

Tests use the `mock` provider only — no real video API calls in CI.