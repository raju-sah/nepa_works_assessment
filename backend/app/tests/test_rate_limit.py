import pytest
from httpx import AsyncClient
from app.core.rate_limit import limiter


@pytest.mark.asyncio
async def test_rate_limiting_enforcement(client: AsyncClient):
    """Verify that exceeding 30 requests per minute triggers HTTP 429 with RFC 7807 problem details."""
    limiter.reset()
    
    # Fire 30 allowed requests
    for _ in range(30):
        res = await client.get("/api/events")
        assert res.status_code == 200

    # 31st request must trigger HTTP 429
    res_exceeded = await client.get("/api/events")
    assert res_exceeded.status_code == 429
    data = res_exceeded.json()
    assert data["error"] == "RATE_LIMIT_EXCEEDED"
    assert "Retry-After" in res_exceeded.headers

    # Reset limiter for subsequent tests
    limiter.reset()
