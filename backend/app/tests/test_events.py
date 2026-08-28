import uuid
from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.exc import OperationalError
from app.database import get_db
from app.main import app


@pytest.mark.asyncio
async def test_create_event_success(client: AsyncClient):
    """Verify POST /api/events creates an event with auto-assigned UUID."""
    payload = {
        "user_id": "usr_test_101",
        "event_type": "page_view",
        "payload": {"path": "/dashboard", "browser": "Chrome"},
    }
    response = await client.post("/api/events", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["user_id"] == "usr_test_101"
    assert data["event_type"] == "page_view"
    assert data["payload"]["path"] == "/dashboard"
    assert "timestamp" in data


@pytest.mark.asyncio
async def test_create_event_with_custom_uuid(client: AsyncClient):
    """Verify POST /api/events accepts and honors a valid client-provided UUID."""
    custom_id = str(uuid.uuid4())
    payload = {
        "id": custom_id,
        "user_id": "usr_test_102",
        "event_type": "user_login",
        "payload": {"method": "google_oauth"},
    }
    response = await client.post("/api/events", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["id"] == custom_id


@pytest.mark.asyncio
async def test_create_event_validation_errors(client: AsyncClient):
    """Verify RFC 7807 422 Unprocessable Entity on invalid payloads."""
    # Missing user_id
    res1 = await client.post(
        "/api/events",
        json={"event_type": "click", "payload": {}},
    )
    assert res1.status_code == 422
    err1 = res1.json()
    assert err1["error"] == "VALIDATION_ERROR"
    assert "details" in err1

    # Blank user_id
    res2 = await client.post(
        "/api/events",
        json={"user_id": "   ", "event_type": "click", "payload": {}},
    )
    assert res2.status_code == 422

    # Malformed timestamp
    res3 = await client.post(
        "/api/events",
        json={
            "user_id": "usr_1",
            "event_type": "click",
            "timestamp": "not-a-valid-date",
        },
    )
    assert res3.status_code == 422


@pytest.mark.asyncio
async def test_database_connection_error_handling(client: AsyncClient):
    """Verify RFC 7807 503 Service Unavailable when DB connection fails."""
    async def mock_failing_db():
        raise OperationalError("connection refused", {}, Exception("PostgreSQL down"))

    app.dependency_overrides[get_db] = mock_failing_db
    try:
        res = await client.get("/api/events")
        assert res.status_code == 503
        data = res.json()
        assert data["error"] == "DATABASE_CONNECTION_ERROR"
        assert "temporarily unavailable" in data["message"]
    finally:
        # Restore normal test DB dependency
        from app.tests.conftest import override_get_db
        app.dependency_overrides[get_db] = override_get_db


@pytest.mark.asyncio
async def test_get_events_pagination(client: AsyncClient):
    """Verify GET /api/events pagination logic."""
    # Ingest 15 events
    for i in range(15):
        await client.post(
            "/api/events",
            json={
                "user_id": f"usr_page_{i}",
                "event_type": "item_click",
                "payload": {"index": i},
            },
        )

    # Page 1 with limit 5
    res = await client.get("/api/events?page=1&limit=5")
    assert res.status_code == 200
    data = res.json()
    assert len(data["data"]) == 5
    assert data["pagination"]["total"] == 15
    assert data["pagination"]["total_pages"] == 3
    assert data["pagination"]["has_next"] is True
    assert data["pagination"]["has_prev"] is False

    # Page 3 with limit 5
    res3 = await client.get("/api/events?page=3&limit=5")
    assert res3.status_code == 200
    data3 = res3.json()
    assert len(data3["data"]) == 5
    assert data3["pagination"]["has_next"] is False
    assert data3["pagination"]["has_prev"] is True


@pytest.mark.asyncio
async def test_get_events_filter_by_type(client: AsyncClient):
    """Verify GET /api/events filters by event_type."""
    await client.post("/api/events", json={"user_id": "u1", "event_type": "purchase", "payload": {}})
    await client.post("/api/events", json={"user_id": "u2", "event_type": "purchase", "payload": {}})
    await client.post("/api/events", json={"user_id": "u3", "event_type": "page_view", "payload": {}})

    res = await client.get("/api/events?event_type=purchase")
    assert res.status_code == 200
    data = res.json()
    assert data["pagination"]["total"] == 2
    assert all(e["event_type"] == "purchase" for e in data["data"])


@pytest.mark.asyncio
async def test_get_events_search_payload(client: AsyncClient):
    """Verify GET /api/events searches inside payload content."""
    await client.post(
        "/api/events",
        json={"user_id": "u1", "event_type": "purchase", "payload": {"item": "Enterprise Plan", "price": 999}},
    )
    await client.post(
        "/api/events",
        json={"user_id": "u2", "event_type": "purchase", "payload": {"item": "Basic Plan", "price": 19}},
    )

    res = await client.get("/api/events?search=Enterprise")
    assert res.status_code == 200
    data = res.json()
    assert data["pagination"]["total"] == 1
    assert data["data"][0]["payload"]["item"] == "Enterprise Plan"
