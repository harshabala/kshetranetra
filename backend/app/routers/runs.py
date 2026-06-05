import html
import json
import re
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_run
from app.models.chat import ChatMessage
from app.models.user import User
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import (
    BranchComparisonResponse,
    ComparisonDiffSummary,
    ReportResponse,
    RunResponse,
    RunSummary,
    SimulationEventResponse,
)
from app.services.playback import serialize_simulation_event
from app.services.report_exporter import ReportExporter

router = APIRouter(tags=["runs"])


@router.get("/runs/compare", response_model=BranchComparisonResponse)
def compare_runs(
    run_a: UUID,
    run_b: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Compare two simulation runs side-by-side, showing shared and divergent events."""
    run_a_obj = get_owned_run(run_a, current_user, db)
    run_b_obj = get_owned_run(run_b, current_user, db)

    scenario_a = db.get(Scenario, run_a_obj.scenario_id)
    scenario_b = db.get(Scenario, run_b_obj.scenario_id)
    if not scenario_a or not scenario_b:
        raise HTTPException(status_code=404, detail="Scenario not found")

    def _root_scenario_id(scenario: Scenario) -> UUID:
        snapshot = scenario.world_state_snapshot or {}
        branch = snapshot.get("_branch")
        if branch and "parent_scenario_id" in branch:
            return UUID(branch["parent_scenario_id"])
        return scenario.id

    root_a = _root_scenario_id(scenario_a)
    root_b = _root_scenario_id(scenario_b)

    if root_a != root_b and run_a_obj.scenario_id != run_b_obj.scenario_id:
        raise HTTPException(
            status_code=400,
            detail="Runs do not share a scenario and cannot be compared",
        )

    # Determine the divergence step
    branch_a = (scenario_a.world_state_snapshot or {}).get("_branch")
    branch_b = (scenario_b.world_state_snapshot or {}).get("_branch")

    divergence_step: int | None = None
    if branch_b and branch_b.get("parent_run_id") == str(run_a):
        divergence_step = int(branch_b.get("branch_from_step", 0))
    elif branch_a and branch_a.get("parent_run_id") == str(run_b):
        divergence_step = int(branch_a.get("branch_from_step", 0))
    elif run_a_obj.scenario_id == run_b_obj.scenario_id:
        divergence_step = 0

    # Fetch events for both runs
    events_a = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_a)
        .order_by(SimulationEvent.step_number)
        .all()
    )
    events_b = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_b)
        .order_by(SimulationEvent.step_number)
        .all()
    )

    shared_events = []
    divergent_events_a = []
    divergent_events_b = []

    if divergence_step is not None:
        for ev in events_a:
            if ev.step_number <= divergence_step:
                shared_events.append(ev)
            else:
                divergent_events_a.append(ev)
        for ev in events_b:
            if ev.step_number > divergence_step:
                divergent_events_b.append(ev)
    else:
        divergent_events_a = list(events_a)
        divergent_events_b = list(events_b)

    serialized_shared = [serialize_simulation_event(e) for e in shared_events]
    serialized_div_a = [serialize_simulation_event(e) for e in divergent_events_a]
    serialized_div_b = [serialize_simulation_event(e) for e in divergent_events_b]

    parts = []
    if divergence_step is not None:
        parts.append(f"Runs diverge at step {divergence_step}.")
    else:
        parts.append("No common branch point detected.")
    parts.append(f"{len(serialized_shared)} shared event(s).")
    parts.append(f"Run A has {len(serialized_div_a)} divergent event(s).")
    parts.append(f"Run B has {len(serialized_div_b)} divergent event(s).")

    return BranchComparisonResponse(
        run_a=RunSummary(
            id=run_a_obj.id,
            scenario_id=run_a_obj.scenario_id,
            created_at=run_a_obj.started_at,
            total_steps=run_a_obj.total_steps,
        ),
        run_b=RunSummary(
            id=run_b_obj.id,
            scenario_id=run_b_obj.scenario_id,
            created_at=run_b_obj.started_at,
            total_steps=run_b_obj.total_steps,
        ),
        shared_events=serialized_shared,
        divergent_events_a=serialized_div_a,
        divergent_events_b=serialized_div_b,
        diff_summary=ComparisonDiffSummary(
            divergence_step=divergence_step,
            shared_event_count=len(serialized_shared),
            divergent_a_count=len(serialized_div_a),
            divergent_b_count=len(serialized_div_b),
            summary=" ".join(parts),
        ),
    )


@router.get("/runs/{run_id}", response_model=RunResponse)
def get_run(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_run(run_id, current_user, db)


@router.get("/runs/{run_id}/events", response_model=list[SimulationEventResponse])
def get_events(
    run_id: UUID,
    from_step: int = 0,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_run(run_id, current_user, db)
    events = (
        db.query(SimulationEvent)
        .filter(
            SimulationEvent.run_id == run_id, SimulationEvent.step_number >= from_step
        )
        .order_by(SimulationEvent.step_number)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [serialize_simulation_event(event) for event in events]


@router.get("/runs/{run_id}/report", response_model=ReportResponse)
def export_run_report(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = get_owned_run(run_id, current_user, db)

    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )
    scenario_snapshot = scenario.world_state_snapshot or {}
    branch_context = scenario_snapshot.get("_branch") if scenario_snapshot else None
    if branch_context:
        parent_run_id = UUID(branch_context["parent_run_id"])
        branch_from_step = int(branch_context.get("branch_from_step", 0))
        parent_events = (
            db.query(SimulationEvent)
            .filter(
                SimulationEvent.run_id == parent_run_id,
                SimulationEvent.step_number <= branch_from_step,
            )
            .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
            .all()
        )
        events = [*parent_events, *events]
    chat_messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.run_id == run_id)
        .order_by(ChatMessage.created_at)
        .all()
    )

    report = ReportExporter().build_markdown(scenario, run, events, chat_messages)

    return ReportResponse(
        filename=f"kshetranetra-run-{run.id}.md",
        content=report,
    )


@router.get("/runs/{run_id}/report/pdf")
def export_run_report_pdf(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = get_owned_run(run_id, current_user, db)

    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )
    scenario_snapshot = scenario.world_state_snapshot or {}
    branch_context = scenario_snapshot.get("_branch") if scenario_snapshot else None
    if branch_context:
        parent_run_id = UUID(branch_context["parent_run_id"])
        branch_from_step = int(branch_context.get("branch_from_step", 0))
        parent_events = (
            db.query(SimulationEvent)
            .filter(
                SimulationEvent.run_id == parent_run_id,
                SimulationEvent.step_number <= branch_from_step,
            )
            .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
            .all()
        )
        events = [*parent_events, *events]
    chat_messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.run_id == run_id)
        .order_by(ChatMessage.created_at)
        .all()
    )

    pdf_bytes = ReportExporter().build_pdf(scenario, run, events, chat_messages)
    filename = f"kshetranetra-run-{run.id}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _slugify(text: str, max_len: int = 40) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:max_len].rstrip("-") or "simulation"


def _build_replay_html(
    scenario_prompt: str,
    time_resolution: str,
    countries: list[str],
    events_json: str,
) -> str:
    safe_prompt = html.escape(scenario_prompt)
    safe_resolution = html.escape(time_resolution)
    safe_countries = html.escape(", ".join(countries) if countries else "N/A")

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>KshetraNetra Replay — {safe_prompt}</title>
<style>
*,*::before,*::after{{box-sizing:border-box;margin:0;padding:0}}
body{{background:#0a0a0a;color:#c0c0c0;font-family:'Courier New',Courier,monospace;font-size:14px;line-height:1.6;overflow-x:hidden}}
.branding{{position:fixed;top:12px;right:16px;font-size:10px;letter-spacing:3px;color:#00ff41;opacity:.7;z-index:100}}
.header{{border-bottom:1px solid #00ff4130;padding:20px 24px;background:#0d0d0d}}
.header h1{{font-size:13px;letter-spacing:3px;color:#00ff41;margin-bottom:8px;text-transform:uppercase}}
.meta{{font-size:11px;color:#888;letter-spacing:1px}}
.meta span{{margin-right:16px}}
.meta .label{{color:#00ff41;margin-right:4px}}
.controls{{display:flex;align-items:center;gap:12px;padding:12px 24px;border-bottom:1px solid #ffffff10;background:#0d0d0d;position:sticky;top:0;z-index:50}}
.controls button{{background:none;border:1px solid #00ff4140;color:#00ff41;font-family:inherit;font-size:11px;letter-spacing:2px;padding:6px 14px;cursor:pointer;transition:all .2s}}
.controls button:hover{{background:#00ff4115;border-color:#00ff41}}
.controls button.active{{background:#00ff4120;border-color:#00ff41}}
.progress-wrap{{flex:1;height:6px;background:#1a1a1a;border-radius:3px;cursor:pointer;position:relative}}
.progress-bar{{height:100%;background:#00ff41;border-radius:3px;transition:width .3s ease}}
.step-counter{{font-size:11px;color:#00ff41;letter-spacing:1px;min-width:80px;text-align:right}}
.events-container{{padding:24px;max-width:900px;margin:0 auto}}
.event-card{{border:1px solid #ffffff10;border-left:3px solid #00ff41;background:#0d0d0d;padding:16px 20px;margin-bottom:12px;transition:all .4s ease;opacity:0;transform:translateY(8px)}}
.event-card.visible{{opacity:1;transform:translateY(0)}}
.event-card.current{{border-color:#00ff41;box-shadow:0 0 20px #00ff4110}}
.event-header{{display:flex;align-items:center;gap:12px;margin-bottom:8px;flex-wrap:wrap}}
.event-step{{font-size:10px;letter-spacing:2px;color:#00ff41;background:#00ff4110;padding:2px 8px;border-radius:2px}}
.event-time{{font-size:10px;letter-spacing:1px;color:#888}}
.event-type{{font-size:10px;letter-spacing:2px;padding:2px 8px;border-radius:2px;text-transform:uppercase;font-weight:bold}}
.type-movement{{color:#2196f3;border:1px solid #2196f340}}
.type-combat{{color:#f44336;border:1px solid #f4433640}}
.type-diplomatic{{color:#4caf50;border:1px solid #4caf5040}}
.type-supply{{color:#ff9800;border:1px solid #ff980040}}
.type-cyber{{color:#9c27b0;border:1px solid #9c27b040}}
.type-escalation{{color:#ff5722;border:1px solid #ff572240}}
.type-default{{color:#00ff41;border:1px solid #00ff4140}}
.event-desc{{font-size:13px;color:#d0d0d0;margin-bottom:6px}}
.event-actors{{font-size:11px;color:#666;letter-spacing:1px}}
.event-actors span{{color:#00ff41}}
.no-events{{text-align:center;padding:80px 24px;color:#555;font-size:13px;letter-spacing:2px}}
.speed-indicator{{font-size:10px;color:#888;letter-spacing:1px}}
@media(max-width:640px){{
  .header{{padding:14px 16px}}
  .controls{{padding:10px 16px;flex-wrap:wrap}}
  .events-container{{padding:16px}}
  .event-card{{padding:12px 14px}}
  .meta{{font-size:10px}}
  .meta span{{display:block;margin-bottom:4px}}
}}
</style>
</head>
<body>
<div class="branding">KSHETRANETRA</div>

<div class="header">
  <h1>{safe_prompt}</h1>
  <div class="meta">
    <span><span class="label">RESOLUTION:</span> {safe_resolution}</span>
    <span><span class="label">COUNTRIES:</span> {safe_countries}</span>
  </div>
</div>

<div class="controls">
  <button id="playBtn" onclick="togglePlay()">PAUSE</button>
  <button id="speedBtn" onclick="cycleSpeed()">1X</button>
  <div class="progress-wrap" id="progressWrap" onclick="seekTo(event)">
    <div class="progress-bar" id="progressBar" style="width:0%"></div>
  </div>
  <div class="step-counter" id="stepCounter">0 / 0</div>
</div>

<div class="events-container" id="eventsContainer"></div>

<script>
var EVENTS = {events_json};
var currentIndex = -1;
var isPlaying = true;
var speeds = [{{label:'0.5X',delay:3000}},{{label:'1X',delay:1500}},{{label:'2X',delay:750}}];
var speedIdx = 1;
var timer = null;

function getTypeClass(t) {{
  var types = ['movement','combat','diplomatic','supply','cyber','escalation'];
  return types.indexOf(t) >= 0 ? 'type-' + t : 'type-default';
}}

function escapeHtml(s) {{
  var d = document.createElement('div');
  d.textContent = s || '';
  return d.innerHTML;
}}

function renderEvent(ev, idx) {{
  var actors = (ev.actors && ev.actors.length) ? ev.actors.map(function(a){{ return '<span>' + escapeHtml(a) + '</span>'; }}).join(', ') : '';
  return '<div class="event-card" id="ev-' + idx + '">' +
    '<div class="event-header">' +
      '<span class="event-step">STEP ' + ev.step_number + '</span>' +
      '<span class="event-time">' + escapeHtml(ev.sim_time) + '</span>' +
      '<span class="event-type ' + getTypeClass(ev.event_type) + '">' + escapeHtml(ev.event_type) + '</span>' +
    '</div>' +
    '<div class="event-desc">' + escapeHtml(ev.description) + '</div>' +
    (actors ? '<div class="event-actors">ACTORS: ' + actors + '</div>' : '') +
  '</div>';
}}

function buildAll() {{
  var c = document.getElementById('eventsContainer');
  if (EVENTS.length === 0) {{
    c.innerHTML = '<div class="no-events">NO EVENTS RECORDED IN THIS SIMULATION</div>';
    document.getElementById('stepCounter').textContent = '0 / 0';
    return;
  }}
  var h = '';
  for (var i = 0; i < EVENTS.length; i++) {{ h += renderEvent(EVENTS[i], i); }}
  c.innerHTML = h;
  document.getElementById('stepCounter').textContent = '0 / ' + EVENTS.length;
}}

function showNext() {{
  if (currentIndex >= EVENTS.length - 1) {{
    isPlaying = false;
    document.getElementById('playBtn').textContent = 'PLAY';
    return;
  }}
  currentIndex++;
  var el = document.getElementById('ev-' + currentIndex);
  if (el) {{
    el.classList.add('visible', 'current');
    el.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
  }}
  if (currentIndex > 0) {{
    var prev = document.getElementById('ev-' + (currentIndex - 1));
    if (prev) prev.classList.remove('current');
  }}
  updateProgress();
  if (isPlaying) {{ timer = setTimeout(showNext, speeds[speedIdx].delay); }}
}}

function updateProgress() {{
  var pct = EVENTS.length > 0 ? ((currentIndex + 1) / EVENTS.length * 100) : 0;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('stepCounter').textContent = (currentIndex + 1) + ' / ' + EVENTS.length;
}}

function togglePlay() {{
  isPlaying = !isPlaying;
  document.getElementById('playBtn').textContent = isPlaying ? 'PAUSE' : 'PLAY';
  if (isPlaying) {{
    if (currentIndex >= EVENTS.length - 1) {{
      resetAll();
    }}
    showNext();
  }} else {{
    clearTimeout(timer);
  }}
}}

function cycleSpeed() {{
  speedIdx = (speedIdx + 1) % speeds.length;
  document.getElementById('speedBtn').textContent = speeds[speedIdx].label;
}}

function seekTo(e) {{
  var wrap = document.getElementById('progressWrap');
  var rect = wrap.getBoundingClientRect();
  var pct = (e.clientX - rect.left) / rect.width;
  var targetIdx = Math.max(0, Math.min(EVENTS.length - 1, Math.floor(pct * EVENTS.length)));
  jumpTo(targetIdx);
}}

function jumpTo(targetIdx) {{
  for (var i = 0; i <= targetIdx; i++) {{
    var el = document.getElementById('ev-' + i);
    if (el) {{ el.classList.add('visible'); el.classList.remove('current'); }}
  }}
  for (var j = targetIdx + 1; j < EVENTS.length; j++) {{
    var el2 = document.getElementById('ev-' + j);
    if (el2) {{ el2.classList.remove('visible', 'current'); }}
  }}
  var cur = document.getElementById('ev-' + targetIdx);
  if (cur) {{
    cur.classList.add('current');
    cur.scrollIntoView({{ behavior: 'smooth', block: 'center' }});
  }}
  currentIndex = targetIdx;
  updateProgress();
}}

function resetAll() {{
  for (var i = 0; i < EVENTS.length; i++) {{
    var el = document.getElementById('ev-' + i);
    if (el) el.classList.remove('visible', 'current');
  }}
  currentIndex = -1;
  updateProgress();
}}

buildAll();
if (EVENTS.length > 0) {{ setTimeout(showNext, 500); }}
</script>
</body>
</html>"""


@router.get("/runs/{run_id}/replay")
def export_run_replay(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export a self-contained HTML replay of a simulation run."""
    run = get_owned_run(run_id, current_user, db)

    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )

    # Include parent branch events if applicable
    scenario_snapshot = scenario.world_state_snapshot or {}
    branch_context = scenario_snapshot.get("_branch") if scenario_snapshot else None
    if branch_context:
        parent_run_id = UUID(branch_context["parent_run_id"])
        branch_from_step = int(branch_context.get("branch_from_step", 0))
        parent_events = (
            db.query(SimulationEvent)
            .filter(
                SimulationEvent.run_id == parent_run_id,
                SimulationEvent.step_number <= branch_from_step,
            )
            .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
            .all()
        )
        events = [*parent_events, *events]

    # Extract country names from world state
    countries: list[str] = []
    actors = scenario_snapshot.get("actors", [])
    if isinstance(actors, list):
        for actor in actors:
            if isinstance(actor, dict):
                country_info = actor.get("country", {})
                name = (
                    country_info.get("name") if isinstance(country_info, dict) else None
                )
                if name:
                    countries.append(name)

    # Build a flat list of event dicts for the replay
    replay_events = []
    for ev in events:
        data = ev.data or {}
        replay_events.append(
            {
                "step_number": ev.step_number,
                "sim_time": ev.sim_time,
                "event_type": ev.event_type,
                "description": ev.description,
                "actors": data.get("actors", []),
            }
        )

    events_json = json.dumps(replay_events, default=str)
    slug = _slugify(scenario.prompt_text)

    html_content = _build_replay_html(
        scenario_prompt=scenario.prompt_text,
        time_resolution=scenario.time_resolution,
        countries=countries,
        events_json=events_json,
    )

    filename = f"replay-{slug}.html"
    return Response(
        content=html_content,
        media_type="text/html",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
