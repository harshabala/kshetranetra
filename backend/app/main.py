import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app.config import settings as app_settings
from app.database import SessionLocal
from app.routers import (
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
    bases_global,
    calculator,
    changelog,
    chat,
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
    paramilitary,
    templates,
    terrain,
    theaters,
    training,
    treaties,
    uavs,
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
from app.ws.annotation_ws import annotation_websocket
from app.ws.simulation_ws import simulation_websocket

logger = logging.getLogger(__name__)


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


@asynccontextmanager
async def lifespan(app_instance):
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
        seed_countries(db)
        seed_builtin_templates(db)
        seed_results = seed_all(db)
        logger.info("Seed loader results: %s", seed_results)
    finally:
        db.close()

    # Start background enrichment scheduler if external enrichment is enabled
    enrichment_task = None
    if app_settings.enable_external_enrichment:
        logger.info(
            "Starting enrichment scheduler (interval=%dh)",
            app_settings.enrichment_refresh_interval_hours,
        )
        enrichment_task = asyncio.create_task(_enrichment_loop())

    yield

    # Cancel background task on shutdown
    if enrichment_task is not None:
        enrichment_task.cancel()
        try:
            await enrichment_task
        except asyncio.CancelledError:
            pass


app = FastAPI(title="KshetraNetra API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# WebSocket routes
@app.websocket("/ws/annotations/{run_id}")
async def ws_annotations(websocket: WebSocket, run_id: str):
    await annotation_websocket(websocket, run_id)


@app.websocket("/ws/simulation/{run_id}")
async def ws_simulation(websocket: WebSocket, run_id: str):
    await simulation_websocket(websocket, run_id)


# Standard Routers
app.include_router(aar.router, prefix="/api")
app.include_router(academies.router, prefix="/api")
app.include_router(air_defense.router, prefix="/api")
app.include_router(air_ops.router, prefix="/api")
app.include_router(airfields.router, prefix="/api")
app.include_router(alliances_deep.router, prefix="/api")
app.include_router(asymmetric.router, prefix="/api")
app.include_router(active_conflicts.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(alerts.router, prefix="/api")
app.include_router(alliances_data.router, prefix="/api")
app.include_router(alliances_detailed.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(auth.router)
app.include_router(annotations.router, prefix="/api")
app.include_router(arms_deals.router, prefix="/api")
app.include_router(bases.router, prefix="/api")
app.include_router(bases_global.router, prefix="/api")
app.include_router(calculator.router, prefix="/api")
app.include_router(changelog.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(chokepoints.router, prefix="/api")
app.include_router(command_control.router, prefix="/api")
app.include_router(decision_game.router, prefix="/api")
app.include_router(defense_budget.router, prefix="/api")
app.include_router(countries.router, prefix="/api")
app.include_router(cyber.router, prefix="/api")
app.include_router(defense_companies.router, prefix="/api")
app.include_router(dew.router, prefix="/api")
app.include_router(diplomacy.router, prefix="/api")
app.include_router(doctrines.router, prefix="/api")
app.include_router(drawings.router, prefix="/api")
app.include_router(ew.router, prefix="/api")
app.include_router(exercises.router, prefix="/api")
app.include_router(flashpoints.router, prefix="/api")
app.include_router(global_response.router, prefix="/api")
app.include_router(forces.router, prefix="/api")
app.include_router(head_to_head.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(hypersonic.router, prefix="/api")
app.include_router(infrastructure.router, prefix="/api")
app.include_router(intel.router, prefix="/api")
app.include_router(intel_agencies.router, prefix="/api")
app.include_router(inventory.router, prefix="/api")
app.include_router(nc2.router, prefix="/api")
app.include_router(logistics.router, prefix="/api")
app.include_router(military_balance.router, prefix="/api")
app.include_router(map_layers.router, prefix="/api")
app.include_router(missiles.router, prefix="/api")
app.include_router(nuclear.router, prefix="/api")
app.include_router(peacekeeping.router, prefix="/api")
app.include_router(recon.router, prefix="/api")
app.include_router(proliferation.router, prefix="/api")
app.include_router(proxy_wars.router, prefix="/api")
app.include_router(reserves.router, prefix="/api")
app.include_router(runs.router, prefix="/api")
app.include_router(satellites.router, prefix="/api")
app.include_router(sanctions.router, prefix="/api")
app.include_router(scenarios.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
app.include_router(shared.router, prefix="/api")
app.include_router(shipping.router, prefix="/api")
app.include_router(arctic_infra.router, prefix="/api")
app.include_router(undersea_cables.router, prefix="/api")
app.include_router(pipelines.router, prefix="/api")
app.include_router(power_grids.router, prefix="/api")
app.include_router(sat_comms.router, prefix="/api")
app.include_router(pnt.router, prefix="/api")
app.include_router(rare_earth.router, prefix="/api")
app.include_router(semiconductors.router, prefix="/api")
app.include_router(paramilitary.router, prefix="/api")
app.include_router(spec_ops.router, prefix="/api")
app.include_router(units.router, prefix="/api")
app.include_router(special_forces.router, prefix="/api")
app.include_router(submarines.router, prefix="/api")
app.include_router(supply_chain.router, prefix="/api")
app.include_router(supply_chains.router, prefix="/api")
app.include_router(templates.router, prefix="/api")
app.include_router(terrain.router, prefix="/api")
app.include_router(theaters.router, prefix="/api")
app.include_router(training.router, prefix="/api")
app.include_router(treaties.router, prefix="/api")
app.include_router(uavs.router, prefix="/api")
app.include_router(wargames.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "online"}
