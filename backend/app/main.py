from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from app.database import SessionLocal
from app.routers import chat, runs, scenarios, settings
from app.seed.seed_countries import seed_countries
from app.ws.simulation_ws import simulation_websocket


@asynccontextmanager
async def lifespan(app_instance):
    db = SessionLocal()
    try:
        seed_countries(db)
    finally:
        db.close()
    yield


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


@app.get("/api/health")
def health():
    return {"status": "online"}


@app.websocket("/ws/runs/{scenario_id}")
async def ws_simulation(websocket: WebSocket, scenario_id: str):
    await simulation_websocket(websocket, scenario_id)
