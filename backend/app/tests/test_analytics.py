from datetime import datetime, timezone
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_analytics_empty_database(client: AsyncClient):
    """Verify GET /api/events/analytics returns valid empty structure when no events exist."""
    res = await client.get("/api/events/analytics")
    assert res.status_code == 200
    data = res.json()
    assert data["total_events_24h"] == 0
    assert data["unique_users_24h"] == 0
    assert data["event_counts_per_type"] == []
    assert data["hourly_trends"] == []


@pytest.mark.asyncio
async def test_analytics_metrics_calculation(client: AsyncClient):
    """Verify GET /api/events/analytics aggregates counts, unique users, and percentages accurately."""
    # Ingest 3 page_views and 1 purchase
    await client.post("/api/events", json={"user_id": "user_A", "event_type": "page_view", "payload": {}})
    await client.post("/api/events", json={"user_id": "user_A", "event_type": "page_view", "payload": {}})
    await client.post("/api/events", json={"user_id": "user_B", "event_type": "page_view", "payload": {}})
    await client.post("/api/events", json={"user_id": "user_C", "event_type": "purchase", "payload": {}})

    res = await client.get("/api/events/analytics")
    assert res.status_code == 200
    data = res.json()

    assert data["total_events_24h"] == 4
    assert data["unique_users_24h"] == 3  # user_A, user_B, user_C

    types = {item["event_type"]: item for item in data["event_counts_per_type"]}
    assert "page_view" in types
    assert types["page_view"]["count"] == 3
    assert types["page_view"]["percentage"] == 75.0

    assert "purchase" in types
    assert types["purchase"]["count"] == 1
    assert types["purchase"]["percentage"] == 25.0
