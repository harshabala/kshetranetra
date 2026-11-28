#!/usr/bin/env bash
# Play and record one full KshetraNetra wargame against Gemini as soon as
# GEMINI_API_KEY is set in the environment.
#
# Security: NEVER prints, logs, or stores GEMINI_API_KEY.
#
# Usage:
#   GEMINI_API_KEY=... ./scripts/live-game.sh
#
# Optional env vars:
#   BACKEND_URL   (default: http://localhost:8000)
#   PRESET_ID     (default: errant-missile)
#   PLAYER_SIDE   (default: IND)
#   LLM_MODEL     (default: gemini-2.5-flash)
#   MAX_TURNS     (default: 20)
#   OUT_DIR       (default: logs/live-games)
set -euo pipefail

if [[ -z "${GEMINI_API_KEY:-}" ]]; then
  echo "ERROR: GEMINI_API_KEY is not set. Export it in your shell and re-run." >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
PRESET_ID="${PRESET_ID:-errant-missile}"
PLAYER_SIDE="${PLAYER_SIDE:-IND}"
LLM_MODEL="${LLM_MODEL:-gemini-2.5-flash}"
MAX_TURNS="${MAX_TURNS:-20}"
OUT_DIR="${OUT_DIR:-$ROOT/logs/live-games}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$OUT_DIR"
TRANSCRIPT_JSON="$OUT_DIR/live-game-$TIMESTAMP.json"
TRANSCRIPT_MD="$OUT_DIR/live-game-$TIMESTAMP.md"

export LLM_PROVIDER="gemini"
export LLM_MODEL

PYTHON_BIN="$ROOT/backend/.venv/bin/python"
if [[ ! -x "$PYTHON_BIN" ]]; then
  PYTHON_BIN="$(command -v python3)"
fi

if ! curl -sf --max-time 5 "$BACKEND_URL/api/health" >/dev/null 2>&1; then
  echo "ERROR: Backend is not reachable at $BACKEND_URL." >&2
  echo "Start the stack with LLM_PROVIDER=gemini and GEMINI_API_KEY set, then re-run." >&2
  exit 1
fi

echo "==> Starting live KshetraNetra game"
echo "    Backend:  $BACKEND_URL"
echo "    Preset:   $PRESET_ID (side: $PLAYER_SIDE)"
echo "    Model:    $LLM_MODEL"
echo "    Output:   $TRANSCRIPT_MD"

"$PYTHON_BIN" - "$BACKEND_URL" "$PRESET_ID" "$PLAYER_SIDE" "$MAX_TURNS" "$TRANSCRIPT_JSON" "$TRANSCRIPT_MD" <<'PY'
import json
import sys
import time
import urllib.error
import urllib.request

backend_url, preset_id, player_side, max_turns_s, out_json, out_md = sys.argv[1:7]
max_turns = int(max_turns_s)
backend_url = backend_url.rstrip("/")


def api_call(method: str, path: str, payload: dict | None = None, token: str | None = None) -> dict:
    url = f"{backend_url}{path}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} on {method} {path}: {body[:400]}") from exc


# Authenticate via dev-guest
guest = api_call("POST", "/api/auth/dev-guest", {})
token = guest["access_token"]

# Start war
t0 = time.perf_counter()
start_resp = api_call(
    "POST",
    "/api/wargame/start",
    {"preset_id": preset_id, "player_side": player_side},
    token=token,
)
start_secs = round(time.perf_counter() - t0, 3)

session_id = start_resp["session_id"]
scene = start_resp["opening_scene"]
turns_log = [
    {
        "turn": scene["turn"],
        "latency_seconds": start_secs,
        "escalation_level": scene.get("escalation_level"),
        "situation": scene.get("situation"),
        "degraded": bool((scene.get("llm_degradation") or {}).get("degraded")),
        "choice_taken": None,
        "outcome": scene.get("outcome"),
    }
]
print(f"Turn {scene['turn']} started in {start_secs:.2f}s (session={session_id})")

while not scene.get("outcome") and scene["turn"] < max_turns:
    choices = scene.get("choices") or []
    if not choices:
        print(f"No choices returned at turn {scene['turn']}; stopping.")
        break
    chosen = choices[0]
    t_turn = time.perf_counter()
    next_scene = api_call(
        "POST",
        f"/api/wargame/{session_id}/decide",
        {"choice_id": chosen["id"], "acting_turn": scene["turn"]},
        token=token,
    )
    elapsed = round(time.perf_counter() - t_turn, 3)
    turns_log.append(
        {
            "turn": next_scene["turn"],
            "latency_seconds": elapsed,
            "escalation_level": next_scene.get("escalation_level"),
            "situation": next_scene.get("situation"),
            "degraded": bool((next_scene.get("llm_degradation") or {}).get("degraded")),
            "choice_taken": {"id": chosen["id"], "label": chosen.get("label")},
            "outcome": next_scene.get("outcome"),
        }
    )
    print(
        f"Turn {next_scene['turn']} resolved in {elapsed:.2f}s "
        f"(choice={chosen['id']}, escalation={next_scene.get('escalation_level')}, "
        f"outcome={next_scene.get('outcome')})"
    )
    scene = next_scene

report = None
try:
    report = api_call("GET", f"/api/wargame/{session_id}/report", token=token)
except Exception as exc:
    report = {"error": str(exc)}

latencies = [t["latency_seconds"] for t in turns_log]
summary = {
    "session_id": session_id,
    "preset_id": preset_id,
    "player_side": player_side,
    "turns_played": len(turns_log),
    "final_outcome": scene.get("outcome"),
    "min_turn_seconds": min(latencies),
    "avg_turn_seconds": round(sum(latencies) / len(latencies), 3),
    "max_turn_seconds": max(latencies),
    "total_seconds": round(sum(latencies), 3),
    "turns": turns_log,
    "report": report,
}

with open(out_json, "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2)

md_lines = [
    f"# Live Game Transcript — {preset_id} ({player_side})",
    "",
    f"- Session ID: `{session_id}`",
    f"- Turns played: {summary['turns_played']}",
    f"- Final outcome: `{summary['final_outcome']}`",
    f"- Turn latency (s): min={summary['min_turn_seconds']}, avg={summary['avg_turn_seconds']}, max={summary['max_turn_seconds']}, total={summary['total_seconds']}",
    "",
    "## Turns",
    "",
]
for t in turns_log:
    choice_str = f" — choice: `{t['choice_taken']['id']}` ({t['choice_taken']['label']})" if t["choice_taken"] else " — opening"
    md_lines.append(
        f"### Turn {t['turn']} ({t['latency_seconds']}s, escalation={t['escalation_level']}, degraded={t['degraded']}){choice_str}"
    )
    md_lines.append("")
    md_lines.append(t["situation"] or "")
    md_lines.append("")

with open(out_md, "w", encoding="utf-8") as f:
    f.write("\n".join(md_lines))

print(f"==> Complete: outcome={summary['final_outcome']}, avg={summary['avg_turn_seconds']}s, max={summary['max_turn_seconds']}s")
print(f"    JSON: {out_json}")
print(f"    MD:   {out_md}")
PY
