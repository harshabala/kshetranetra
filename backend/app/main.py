import asyncio
import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from app.middleware.body_limit import BodySizeLimitMiddleware
from app.middleware.csrf import CookieOriginCheckMiddleware

from app.config import get_cors_origins, get_redis_url, settings as app_settings
from app.database import get_db
from app.logging_setup import configure_logging
from app.middleware import (
    RateLimitMiddleware,
    RequestContextMiddleware,
    SecurityHeadersMiddleware,
)
from app.dependencies.auth import get_current_user
from app.database import SessionLocal
from app.routers import (
    health as health_router,
    metrics as metrics_router,
    stats,
    active_conflicts,
    admin,
    aar,
    academies,
    air_defense,
    air_ops,
    airfields,
    alerts,
    alliances_data,
    alliances_deep,
    alliances_detailed,
    analytics,
    annotations,
    arms_deals,
    asymmetric,
    auth,
    bases,
    batch_runs,
    bases_global,
    calculator,
    changelog,
    chat,
    client_logs,
    chokepoints,
    command_control,
    countries,
    cyber,
    decision_game,
    defense_budget,
    defense_companies,
    dew,
    diplomacy,
    doctrines,
    drawings,
    ew,
    exercises,
    flashpoints,
    forces,
    global_response,
    head_to_head,
    history,
    hypersonic,
    infrastructure,
    intel,
    intel_agencies,
    inventory,
    logistics,
    nc2,
    map_layers,
    military_balance,
    missiles,
    nuclear,
    peacekeeping,
    recon,
    proliferation,
    proxy_wars,
    reserves,
    runs,
    sanctions,
    satellites,
    scenarios,
    settings,
    shared,
    shipping,
    spec_ops,
    units,
    special_forces,
    submarines,
    supply_chain,
    supply_chains,
    osint,
    paramilitary,
    templates,
    terrain,
    theaters,
    training,
    treaties,
    uavs,
    wargame,
    wargames,
    arctic_infra,
    undersea_cables,
    pipelines,
    power_grids,
    sat_comms,
    pnt,
    rare_earth,
    semiconductors,
)
from app.routers.templates import seed_builtin_templates
from app.seed.seed_countries import seed_countries
from app.seed.seed_loader import seed_all
from app.services.enrichment_scheduler import run_refresh
from app.services.object_storage import validate_object_storage_configuration
from app.services.recap_recovery import (
    start_recap_recovery_supervisor,
    stop_recap_recovery_supervisor,
)
from app.services.research_agent import refresh_dyad_intelligence
from app.services.wargame_telemetry import start_telemetry_outbox_recovery
from app.ws.alerts_ws import alerts_websocket
from app.ws.annotation_ws import annotation_websocket
from app.ws.simulation_ws import simulation_websocket
from app.ws.wargame_ws import wargame_websocket

configure_logging(app_settings.log_level, app_settings.environment)
logger = logging.getLogger(__name__)


def _init_sentry() -> None:
    if not app_settings.sentry_dsn:
        return
    try:
        import sentry_sdk
        from sentry_sdk.integrations.fastapi import FastApiIntegration

        sentry_sdk.init(
            dsn=app_settings.sentry_dsn,
            environment=app_settings.environment,
            integrations=[FastApiIntegration()],
            traces_sample_rate=0.1 if app_settings.environment == "production" else 0.0,
        )
        logger.info("Sentry initialized for environment=%s", app_settings.environment)
    except ImportError:
        logger.warning("SENTRY_DSN set but sentry-sdk not installed (pip install sentry-sdk)")


_init_sentry()


async def _enrichment_loop() -> None:
    """Background loop that periodically refreshes enrichment data."""
    interval = app_settings.enrichment_refresh_interval_hours * 3600
    while True:
        await asyncio.sleep(interval)
        logger.info("Scheduled enrichment refresh starting")
        db = SessionLocal()
        try:
            run_refresh(source=None, db=db)
            logger.info("Scheduled enrichment refresh completed")
        except Exception:
            logger.exception("Scheduled enrichment refresh failed")
        finally:
            db.close()


async def _intelligence_refresh_loop() -> None:
    """Monthly, opt-in refresh for reviewed curated dyads only."""
    interval = app_settings.intelligence_refresh_interval_hours * 3600
    while True:
        await asyncio.sleep(interval)
        await _dispatch_intelligence_refresh_cycle()


async def _dispatch_intelligence_refresh_cycle() -> None:
    """Dispatch blocking ingestion work away from FastAPI's event loop."""
    await asyncio.to_thread(_run_intelligence_refresh_cycle)


def _close_refresh_session(db) -> None:
    """Small seam for scheduler tests; production sessions always expose close."""
    db.close()


def _run_intelligence_refresh_cycle() -> None:
    """Run each configured dyad independently so one bad feed cannot halt refreshes."""
    dyads = [value.strip() for value in app_settings.intelligence_refresh_dyads.split(",") if value.strip()]
    for dyad in dyads:
        db = SessionLocal()
        try:
            result = refresh_dyad_intelligence(db, dyad)
            logger.info("Scheduled intelligence refresh %s: %s", dyad, result.status)
        except Exception:
            logger.exception("Scheduled intelligence refresh failed for %s", dyad)
        finally:
            _close_refresh_session(db)


@asynccontextmanager
async def lifespan(app_instance):
    # One non-secret line so operators can confirm the effective limits.
    logger.info(
        "Startup config env=%s llm=%s/%s caps(user/day llm=%d img=%d vid=%d; "
        "global/day llm=%d img=%d vid=%d) llm_burst=%d/min max_turns=%d "
        "encrypted_provider_keys=%s redis=%s",
        app_settings.environment,
        app_settings.llm_provider,
        app_settings.llm_model,
        app_settings.daily_llm_turns_per_user,
        app_settings.daily_image_gens_per_user,
        app_settings.video_max_per_user_per_day,
        app_settings.global_daily_llm_calls_cap,
        app_settings.global_daily_image_gens_cap,
        app_settings.global_daily_video_gens_cap,
        app_settings.rate_limit_llm_per_minute,
        app_settings.max_turns_per_war,
        bool(app_settings.settings_encryption_key),
        bool(get_redis_url()),
    )
    db = SessionLocal()
    try:
        import os
        max_attempts = 1 if os.getenv("TESTING") == "true" else 30
        for attempt in range(max_attempts):
            try:
                db.execute(text("SELECT 1"))
                db.commit()
                break
            except OperationalError:
                db.rollback()
                if attempt == max_attempts - 1:
                    raise
                await asyncio.sleep(1)
        if os.getenv("TESTING") != "true":
            seed_countries(db)
            seed_builtin_templates(db)
            seed_results = seed_all(db)
            logger.info("Seed loader results: %s", seed_results)
    finally:
        db.close()

    if app_settings.environment.lower() == "production":
        validate_object_storage_configuration()
    start_telemetry_outbox_recovery()

    # The API owns the no-Redis supervisor. Production with Redis delegates to
    # the dedicated worker, avoiding two periodic consumers in one deployment.
    recovery_handle = None
    if not get_redis_url():
        recovery_handle = start_recap_recovery_supervisor()

    # Start background enrichment scheduler if external enrichment is enabled
    enrichment_task = None
    intelligence_task = None
    if app_settings.enable_external_enrichment:
        logger.info(
            "Starting enrichment scheduler (interval=%dh)",
            app_settings.enrichment_refresh_interval_hours,
        )
        enrichment_task = asyncio.create_task(_enrichment_loop())
    if app_settings.enable_intelligence_refresh:
        logger.info("Starting monthly intelligence refresh scheduler")
        intelligence_task = asyncio.create_task(_intelligence_refresh_loop())

    yield

    # Cancel background task on shutdown
    if enrichment_task is not None:
        enrichment_task.cancel()
        try:
            await enrichment_task
        except asyncio.CancelledError:
            pass
    if intelligence_task is not None:
        intelligence_task.cancel()
        try:
            await intelligence_task
        except asyncio.CancelledError:
            pass
    stop_recap_recovery_supervisor(recovery_handle)


_is_production = app_settings.environment.strip().lower() == "production"
_expose_api_docs = not _is_production or app_settings.expose_api_docs

app = FastAPI(
    title="KshetraNetra API",
    version=app_settings.app_version,
    lifespan=lifespan,
    debug=app_settings.debug,
    # Interactive docs and the schema map every endpoint; keep them off in
    # production unless explicitly requested.
    docs_url="/docs" if _expose_api_docs else None,
    redoc_url="/redoc" if _expose_api_docs else None,
    openapi_url="/openapi.json" if _expose_api_docs else None,
)

if os.getenv("TESTING") != "true":
    app.add_middleware(
        RateLimitMiddleware,
        auth_limit_per_minute=app_settings.rate_limit_auth_per_minute,
        api_limit_per_minute=app_settings.rate_limit_api_per_minute,
        llm_limit_per_minute=app_settings.rate_limit_llm_per_minute,
    )
app.add_middleware(CookieOriginCheckMiddleware, allowed_origins=get_cors_origins())
app.add_middleware(BodySizeLimitMiddleware, max_body_bytes=app_settings.max_request_body_bytes)
app.add_middleware(RequestContextMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
)


# WebSocket routes
@app.websocket("/ws/annotations/{run_id}")
async def ws_annotations(websocket: WebSocket, run_id: str):
    await annotation_websocket(websocket, run_id)


@app.websocket("/ws/simulation/{run_id}")
async def ws_simulation(websocket: WebSocket, run_id: str):
    await simulation_websocket(websocket, run_id)


@app.websocket("/ws/alerts")
async def ws_alerts(websocket: WebSocket):
    await alerts_websocket(websocket)


@app.websocket("/ws/wargame/{session_id}")
async def ws_wargame(websocket: WebSocket, session_id: str):
    await wargame_websocket(websocket, session_id)


# Standard Routers — JWT required except auth (login/register) and shared public briefing GET
API_AUTH = [Depends(get_current_user)]


def _api(router):
    app.include_router(router, prefix="/api", dependencies=API_AUTH)


_api(aar.router)
_api(academies.router)
_api(air_defense.router)
_api(air_ops.router)
_api(airfields.router)
_api(alliances_deep.router)
_api(asymmetric.router)
_api(active_conflicts.router)
_api(admin.router)
_api(alerts.router)
_api(alliances_data.router)
_api(alliances_detailed.router)
_api(analytics.router)
app.include_router(auth.router)
app.include_router(client_logs.router)  # Public — no JWT required
_api(annotations.router)
_api(arms_deals.router)
_api(bases.router)
_api(batch_runs.router)
_api(bases_global.router)
_api(calculator.router)
_api(changelog.router)
_api(chat.router)
_api(chokepoints.router)
_api(command_control.router)
_api(decision_game.router)
_api(defense_budget.router)
_api(countries.router)
_api(cyber.router)
_api(defense_companies.router)
_api(dew.router)
_api(diplomacy.router)
_api(doctrines.router)
_api(drawings.router)
_api(ew.router)
_api(exercises.router)
_api(flashpoints.router)
_api(global_response.router)
_api(forces.router)
_api(head_to_head.router)
_api(history.router)
_api(hypersonic.router)
_api(infrastructure.router)
_api(intel.router)
_api(intel_agencies.router)
_api(inventory.router)
_api(nc2.router)
_api(logistics.router)
_api(military_balance.router)
_api(map_layers.router)
_api(missiles.router)
_api(nuclear.router)
_api(osint.router)
_api(peacekeeping.router)
_api(recon.router)
_api(proliferation.router)
_api(proxy_wars.router)
_api(reserves.router)
_api(runs.router)
_api(satellites.router)
_api(sanctions.router)
_api(scenarios.router)
app.include_router(settings.router, prefix="/api")  # Public read-only LLM status (no secrets exposed)
app.include_router(shared.router, prefix="/api")

from app.schemas.wargame import WargamePresetsListResponse
from app.services.wargame_presets import list_wargame_preset_summaries


@app.get("/api/wargame/presets", response_model=WargamePresetsListResponse)
def list_wargame_presets_public(db=Depends(get_db)):
    """Public catalog of curated wargame presets (no auth required)."""
    return WargamePresetsListResponse(presets=list_wargame_preset_summaries(db))
_api(shipping.router)
_api(arctic_infra.router)
_api(undersea_cables.router)
_api(pipelines.router)
_api(power_grids.router)
_api(sat_comms.router)
_api(pnt.router)
_api(rare_earth.router)
_api(semiconductors.router)
_api(paramilitary.router)
_api(spec_ops.router)
_api(units.router)
_api(special_forces.router)
_api(submarines.router)
_api(supply_chain.router)
_api(supply_chains.router)
_api(templates.router)
_api(terrain.router)
_api(theaters.router)
_api(training.router)
_api(treaties.router)
_api(uavs.router)
_api(wargame.router)
_api(wargames.router)


app.include_router(stats.router, prefix="/api")


app.include_router(health_router.router, prefix="/api")
app.include_router(metrics_router.router, prefix="/api")


@app.get("/api/health")
def health(db=Depends(get_db)):
    """Public health check — DB connectivity and deployment metadata."""
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
        db.commit()
    except Exception:
        db.rollback()
        db_status = "disconnected"
    status = "online" if db_status == "connected" else "degraded"
    return {
        "status": status,
        "database": db_status,
        "version": app_settings.app_version,
        "environment": app_settings.environment,
    }
