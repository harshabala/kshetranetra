from fastapi import WebSocket, WebSocketDisconnect

from app.database import SessionLocal
from app.services.alert_broadcaster import alert_broadcaster
from app.ws.simulation_ws import _authenticate_websocket


async def alerts_websocket(websocket: WebSocket):
    """Authenticated global alert broadcast channel."""
    await websocket.accept()
    db = SessionLocal()
    try:
        user = await _authenticate_websocket(websocket, db)
        if not user:
            return
        await alert_broadcaster.register(websocket, str(user.id))
        try:
            while True:
                await websocket.receive_text()
        except WebSocketDisconnect:
            pass
        finally:
            await alert_broadcaster.disconnect(websocket)
    finally:
        db.close()
