import asyncio
import json
import logging
from typing import Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

logger = logging.getLogger("app.websocket")
router = APIRouter(tags=["Realtime"])


class ConnectionManager:
    """
    Thread-safe WebSocket Connection Manager supporting real-time broadcasting,
    heartbeat pings, and graceful eviction of dead client connections.
    """

    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        async with self._lock:
            self.active_connections.add(websocket)
        logger.info(f"WebSocket client connected. Active connections: {len(self.active_connections)}")

    async def disconnect(self, websocket: WebSocket):
        async with self._lock:
            self.active_connections.discard(websocket)
        logger.info(f"WebSocket client disconnected. Remaining connections: {len(self.active_connections)}")

    async def broadcast_event(self, event_data: dict):
        """
        Broadcast serialized event data to all connected clients.
        Evicts any dead/broken client connections non-blockingly.
        """
        message = json.dumps({
            "type": "NEW_EVENT",
            "data": event_data,
        })
        async with self._lock:
            connections = list(self.active_connections)

        if not connections:
            return

        dead_connections = []
        for connection in connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.warning(f"Error sending message to client: {e}")
                dead_connections.append(connection)

        if dead_connections:
            async with self._lock:
                for dead in dead_connections:
                    self.active_connections.discard(dead)


# Global WebSocket ConnectionManager instance
manager = ConnectionManager()


@router.websocket("/ws/events")
async def websocket_events_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time event streaming and dashboard live updates.
    """
    await manager.connect(websocket)
    try:
        while True:
            # Listen for client ping / heartbeat messages
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket unexpected error: {e}")
        await manager.disconnect(websocket)
