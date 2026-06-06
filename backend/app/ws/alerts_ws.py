from fastapi import WebSocket, WebSocketDisconnect

from app.services.alert_broadcaster import alert_broadcaster


async def alerts_websocket(websocket: WebSocket):
    """Read-only global alert broadcast channel (no auth required)."""
    await alert_broadcaster.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        await alert_broadcaster.disconnect(websocket)