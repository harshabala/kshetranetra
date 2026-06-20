import json
import uuid
from collections import defaultdict

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.annotation import MapAnnotation
from app.models.drawing import MapDrawing
from app.models.simulation import SimulationRun
from app.schemas.annotation import AnnotationResponse
from app.schemas.drawing import DrawingResponse


class AnnotationConnectionManager:
    """Manages WebSocket connections per run_id for real-time annotation sync."""

    def __init__(self):
        self.rooms: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, run_id: str, websocket: WebSocket):
        await websocket.accept()
        self.rooms[run_id].append(websocket)

    def disconnect(self, run_id: str, websocket: WebSocket):
        clients = self.rooms.get(run_id, [])
        if websocket in clients:
            clients.remove(websocket)
        if not clients and run_id in self.rooms:
            del self.rooms[run_id]

    def client_count(self, run_id: str) -> int:
        return len(self.rooms.get(run_id, []))

    async def broadcast(self, run_id: str, message: dict, exclude: WebSocket | None = None):
        clients = list(self.rooms.get(run_id, []))
        payload = json.dumps(message)
        disconnected: list[WebSocket] = []
        for client in clients:
            if client is exclude:
                continue
            try:
                await client.send_text(payload)
            except Exception:
                disconnected.append(client)
        for client in disconnected:
            self.disconnect(run_id, client)


annotation_manager = AnnotationConnectionManager()


def _annotation_to_dict(annotation: MapAnnotation) -> dict:
    resp = AnnotationResponse.model_validate(annotation)
    data = resp.model_dump(mode="json")
    # Ensure UUID fields are strings
    data["id"] = str(data["id"])
    data["run_id"] = str(data["run_id"])
    return data


def _drawing_to_dict(drawing: MapDrawing) -> dict:
    resp = DrawingResponse.model_validate(drawing)
    data = resp.model_dump(mode="json")
    data["id"] = str(data["id"])
    data["run_id"] = str(data["run_id"])
    return data


VALID_DRAWING_TYPES = {"polygon", "polyline", "rectangle", "circle"}


async def annotation_websocket(websocket: WebSocket, run_id: str):
    """Handle annotation WebSocket connections for real-time sync."""
    await annotation_manager.connect(run_id, websocket)
    db: Session = SessionLocal()

    try:
        # Notify all clients about the new user
        count = annotation_manager.client_count(run_id)
        await annotation_manager.broadcast(run_id, {
            "type": "user_joined",
            "count": count,
        })

        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "add_annotation":
                data = msg.get("data", {})

                # Validate run exists
                run = db.get(SimulationRun, uuid.UUID(run_id))
                if not run:
                    await websocket.send_json({"type": "error", "message": "Run not found"})
                    continue

                annotation = MapAnnotation(
                    run_id=uuid.UUID(run_id),
                    latitude=data.get("lat", 0),
                    longitude=data.get("lng", 0),
                    title=data.get("title", ""),
                    content=data.get("content", ""),
                    annotation_type=data.get("type", "note"),
                    color=data.get("color", "#00ff41"),
                    icon=data.get("icon", "pin"),
                    step_number=data.get("step_number"),
                )
                db.add(annotation)
                db.commit()
                db.refresh(annotation)

                annotation_dict = _annotation_to_dict(annotation)

                # Broadcast to all clients including sender
                await annotation_manager.broadcast(run_id, {
                    "type": "annotation_added",
                    "annotation": annotation_dict,
                })

            elif msg_type == "delete_annotation":
                annotation_id = msg.get("annotation_id")
                if not annotation_id:
                    continue

                annotation = db.get(MapAnnotation, uuid.UUID(annotation_id))
                if annotation and str(annotation.run_id) == run_id:
                    db.delete(annotation)
                    db.commit()

                    # Broadcast to all clients including sender
                    await annotation_manager.broadcast(run_id, {
                        "type": "annotation_deleted",
                        "annotation_id": annotation_id,
                    })

            elif msg_type == "add_drawing":
                data = msg.get("data", {})

                # Validate run exists
                run = db.get(SimulationRun, uuid.UUID(run_id))
                if not run:
                    await websocket.send_json({"type": "error", "message": "Run not found"})
                    continue

                drawing_type = data.get("drawing_type", "")
                if drawing_type not in VALID_DRAWING_TYPES:
                    await websocket.send_json({"type": "error", "message": "Invalid drawing_type"})
                    continue

                drawing = MapDrawing(
                    run_id=uuid.UUID(run_id),
                    drawing_type=drawing_type,
                    coordinates=data.get("coordinates", []),
                    label=data.get("label"),
                    color=data.get("color", "#00ff41"),
                    stroke_width=data.get("stroke_width", 2),
                    fill_opacity=data.get("fill_opacity", 0.15),
                    step_number=data.get("step_number"),
                )
                db.add(drawing)
                db.commit()
                db.refresh(drawing)

                drawing_dict = _drawing_to_dict(drawing)

                await annotation_manager.broadcast(run_id, {
                    "type": "drawing_added",
                    "drawing": drawing_dict,
                })

            elif msg_type == "delete_drawing":
                drawing_id = msg.get("drawing_id")
                if not drawing_id:
                    continue

                drawing = db.get(MapDrawing, uuid.UUID(drawing_id))
                if drawing and str(drawing.run_id) == run_id:
                    db.delete(drawing)
                    db.commit()

                    await annotation_manager.broadcast(run_id, {
                        "type": "drawing_deleted",
                        "drawing_id": drawing_id,
                    })

    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        annotation_manager.disconnect(run_id, websocket)
        db.close()

        # Notify remaining clients about the departure
        count = annotation_manager.client_count(run_id)
        await annotation_manager.broadcast(run_id, {
            "type": "user_left",
            "count": count,
        })
