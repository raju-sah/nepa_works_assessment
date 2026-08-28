import json
from starlette.testclient import TestClient
from app.main import app


def test_websocket_ping_pong():
    """Verify WebSocket /ws/events connection and PING/PONG heartbeat."""
    client = TestClient(app)
    with client.websocket_connect("/ws/events") as websocket:
        websocket.send_text(json.dumps({"type": "PING"}))
        data = websocket.receive_text()
        msg = json.loads(data)
        assert msg.get("type") == "PONG"


def test_websocket_broadcast_on_event_creation():
    """Verify WebSocket client receives real-time broadcast when an event is posted."""
    client = TestClient(app)
    with client.websocket_connect("/ws/events") as websocket:
        # Trigger POST /api/events
        post_res = client.post(
            "/api/events",
            json={
                "user_id": "usr_ws_test",
                "event_type": "page_view",
                "payload": {"url": "/live-stream"},
            },
        )
        assert post_res.status_code == 201

        # Client should receive NEW_EVENT broadcast
        data = websocket.receive_text()
        msg = json.loads(data)
        assert msg.get("type") == "NEW_EVENT"
        assert msg["data"]["user_id"] == "usr_ws_test"
        assert msg["data"]["event_type"] == "page_view"
