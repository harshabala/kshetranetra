import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app.config import settings as app_settings
from app.database import SessionLocal
from app.routers import analytics, annotations, bases, changelog, chat, drawings, inventory, map_layers, runs, scenarios, settings, shared, templates
from app.routers import admin as admin_router_module
from app.routers.templates import seed_builtin_templates
from app.seed.seed_countries import seed_countries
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
        for attempt in range(30):
            try:
                db.execute(text("SELECT 1"))
                db.commit()
                break
            except OperationalError:
                db.rollback()
                if attempt == 29:
                    raise
                await asyncio.sleep(1)
        seed_countries(db)
        seed_builtin_templates(db)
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
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scenarios.router, prefix="/api")
app.include_router(runs.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(map_layers.router, prefix="/api")
app.include_router(shared.router, prefix="/api")
app.include_router(admin_router_module.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(annotations.router, prefix="/api")
app.include_router(drawings.router, prefix="/api")
app.include_router(templates.router, prefix="/api")
app.include_router(changelog.router, prefix="/api")
app.include_router(inventory.router, prefix="/api")
app.include_router(bases.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "online"}


@app.websocket("/ws/runs/{scenario_id}")
async def ws_simulation(websocket: WebSocket, scenario_id: str):
    await simulation_websocket(websocket, scenario_id)


@app.websocket("/ws/annotations/{run_id}")
async def ws_annotations(websocket: WebSocket, run_id: str):
    await annotation_websocket(websocket, run_id)
