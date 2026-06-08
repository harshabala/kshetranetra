#!/usr/bin/env python3
"""Drive a live KshetraNetra simulation over WebSocket (no browser required)."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys

import httpx
import websockets


async def run_simulation(
    *,
    api_base: str,
    prompt: str,
    token: str | None,
    tempo: str,
    intensity: str,
) -> str:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    async with httpx.AsyncClient(timeout=120.0) as client:
        if not token:
            guest = await client.post(f"{api_base}/api/auth/dev-guest")
            guest.raise_for_status()
            token = guest.json()["access_token"]
            headers["Authorization"] = f"Bearer {token}"

        scenario_resp = await client.post(
            f"{api_base}/api/scenarios",
            headers=headers,
            json={"prompt": prompt},
        )
        scenario_resp.raise_for_status()
        scenario_id = scenario_resp.json()["id"]
        print(f"scenario_id={scenario_id}")

        ws_base = api_base.replace("https://", "wss://").replace("http://", "ws://")
        uri = f"{ws_base}/ws/simulation/{scenario_id}?token={token}"

    run_id = None
    step_count = 0
    async with websockets.connect(uri, max_size=8_000_000) as ws:
        while True:
            msg = json.loads(await ws.recv())
            mtype = msg.get("type")
            print(f"← {mtype}", flush=True)

            if mtype == "enrichment_step":
                print(f"   {msg.get('step')}: {msg.get('detail')}")
            elif mtype == "briefing":
                config = msg.get("data", {}).get("config", {})
                actors = [c.get("name") for c in config.get("countries", [])]
                print(f"   actors: {', '.join(actors)} · horizon={config.get('time_horizon_days')}d")
                await ws.send(
                    json.dumps(
                        {
                            "type": "control",
                            "action": "start",
                            "profile": {"tempo": tempo, "intensity": intensity},
                        }
                    )
                )
                print("→ control/start", flush=True)
            elif mtype == "simulation_event":
                if not msg.get("historical"):
                    step_count += 1
                    data = msg.get("data", {})
                    events = data.get("events", [])
                    print(f"   step {data.get('step_number')}: {len(events)} events · tension={data.get('state_update', {}).get('tension_level')}")
            elif mtype == "simulation_complete":
                run_id = msg.get("run_id")
                print(f"✓ complete run_id={run_id} steps={step_count}")
                break
            elif mtype == "error":
                raise RuntimeError(msg.get("message", "simulation error"))

    return run_id or ""


def main() -> int:
    parser = argparse.ArgumentParser(description="Run a live KshetraNetra simulation")
    parser.add_argument("--api", default="http://localhost:8000", help="Backend base URL")
    parser.add_argument("--token", default=None, help="JWT (optional; uses dev-guest if omitted)")
    parser.add_argument(
        "--prompt",
        default="India-China border escalation in Ladakh with Pakistan as third front",
    )
    parser.add_argument("--tempo", default="fast", choices=["fast", "balanced", "deliberate"])
    parser.add_argument("--intensity", default="balanced", choices=["low", "balanced", "high"])
    args = parser.parse_args()

    try:
        run_id = asyncio.run(
            run_simulation(
                api_base=args.api.rstrip("/"),
                prompt=args.prompt,
                token=args.token,
                tempo=args.tempo,
                intensity=args.intensity,
            )
        )
        print(f"RUN_ID={run_id}")
        return 0
    except Exception as exc:
        print(f"FAILED: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())