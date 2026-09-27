import json
import uuid
from collections import defaultdict

from fastapi import WebSocket, WebSocketDisconnect, WebSocketException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.annotation import MapAnnotation
from app.models.drawing import MapDrawing
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.models.user import User
from app.schemas.annotation import AnnotationResponse
from app.schemas.drawing import DrawingResponse
from app.services.auth_service import AuthService


async def _authenticate_websocket(websocket: WebSocket, db: Session) -> User | None:
    token = websocket.query_params.get("token")
    if not token:
        await websocket.send_json(
            {"type": "error", "message": "Authentication required"}
        )
        await websocket.close(code=4001)
        return None

    payload = AuthService.decode_access_token(token)
    if not payload:
        await websocket.send_json({"type": "error", "message": "Invalid token"})
        await websocket.close(code=4001)
        return None

    user_id = payload.get("sub")
    if not user_id:
        await websocket.send_json({"type": "error", "message": "Invalid token payload"})
        await websocket.close(code=4001)
        return None

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active or not AuthService.token_is_current(payload, user):
        await websocket.send_json(
            {"type": "error", "message": "User not found or inactive"}
        )
        await websocket.close(code=4001)
        return None

    return user


def _check_run_ownership_for_websocket(
    run: SimulationRun, user: User, db: Session
) -> bool:
    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        return False
    if user.role == "admin":
        return True
    # Ownerless scenarios are admin-only, matching check_scenario_ownership.
    return scenario.user_id is not None and str(scenario.user_id) == str(user.id)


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

    async def broadcast(
        self, run_id: str, message: dict, exclude: WebSocket | None = None
    ):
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
    db: Session = SessionLocal()

    try:
        user = await _authenticate_websocket(websocket, db)
        if not user:
            return

        try:
            run_uuid = uuid.UUID(run_id)
        except ValueError:
            await websocket.send_json(
                {"type": "error", "message": "Invalid run id"}
            )
            await websocket.close(code=4400)
            return

        run = db.get(SimulationRun, run_uuid)
        if not run:
            await websocket.send_json({"type": "error", "message": "Run not found"})
            await websocket.close(code=4004)
            return

        if not _check_run_ownership_for_websocket(run, user, db):
            await websocket.send_json({"type": "error", "message": "Not authorized"})
            await websocket.close(code=4003)
            return

        await annotation_manager.connect(run_id, websocket)

        count = annotation_manager.client_count(run_id)
        await annotation_manager.broadcast(
            run_id,
            {
                "type": "user_joined",
                "count": count,
            },
        )

        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "add_annotation":
                data = msg.get("data", {})

                # run_id already validated as a UUID at the top of this handler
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

                await annotation_manager.broadcast(
                    run_id,
                    {
                        "type": "annotation_added",
                        "annotation": annotation_dict,
                    },
                )

            elif msg_type == "delete_annotation":
                annotation_id = msg.get("annotation_id")
                if not annotation_id:
                    continue

                try:
                    annotation_uuid = uuid.UUID(annotation_id)
                except ValueError:
                    await websocket.send_json(
                        {"type": "error", "message": "Invalid annotation id"}
                    )
                    continue

                annotation = db.get(MapAnnotation, annotation_uuid)
                if annotation and str(annotation.run_id) == run_id:
                    db.delete(annotation)
                    db.commit()

                    await annotation_manager.broadcast(
                        run_id,
                        {
                            "type": "annotation_deleted",
                            "annotation_id": annotation_id,
                        },
                    )

            elif msg_type == "add_drawing":
                data = msg.get("data", {})

                drawing_type = data.get("drawing_type", "")
                if drawing_type not in VALID_DRAWING_TYPES:
                    await websocket.send_json(
                        {"type": "error", "message": "Invalid drawing_type"}
                    )
                    continue

                # run_id already validated as a UUID at the top of this handler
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

                await annotation_manager.broadcast(
                    run_id,
                    {
                        "type": "drawing_added",
                        "drawing": drawing_dict,
                    },
                )

            elif msg_type == "delete_drawing":
                drawing_id = msg.get("drawing_id")
                if not drawing_id:
                    continue

                try:
                    drawing_uuid = uuid.UUID(drawing_id)
                except ValueError:
                    await websocket.send_json(
                        {"type": "error", "message": "Invalid drawing id"}
                    )
                    continue

                drawing = db.get(MapDrawing, drawing_uuid)
                if drawing and str(drawing.run_id) == run_id:
                    db.delete(drawing)
                    db.commit()

                    await annotation_manager.broadcast(
                        run_id,
                        {
                            "type": "drawing_deleted",
                            "drawing_id": drawing_id,
                        },
                    )

    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        annotation_manager.disconnect(run_id, websocket)
        db.close()

        count = annotation_manager.client_count(run_id)
        await annotation_manager.broadcast(
            run_id,
            {
                "type": "user_left",
                "count": count,
            },
        )
