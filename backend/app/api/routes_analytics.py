from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.rate_limit import limiter
from app.database import get_db
from app.models.event import EventModel
from app.schemas.event import (
    AnalyticsResponse,
    EventTypeCount,
    HourlyTrend,
    TimeRange,
    RFC7807Error,
)

settings = get_settings()
router = APIRouter(prefix="/api/events", tags=["Analytics"])


@router.get(
    "/analytics",
    response_model=AnalyticsResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve aggregate analytics metrics over the past 24 hours",
    responses={
        422: {"model": RFC7807Error, "description": "Validation Error"},
        429: {"model": RFC7807Error, "description": "Rate Limit Exceeded"},
        503: {"model": RFC7807Error, "description": "Database Connection Error"},
    }
)
@limiter.limit(f"{settings.RATE_LIMIT_PER_MINUTE}/minute")
async def get_analytics(
    request: Request,
    response: Response,
    hours: int = Query(24, ge=1, le=168, description="Time window in hours (default 24h)"),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve real-time aggregate analytics over the specified time window:
    - Total event count
    - Unique active users
    - Breakdown & percentage distribution by event type
    - Hourly activity volume trends
    """
    now = datetime.now(timezone.utc)
    start_time = now - timedelta(hours=hours)

    # 1. Total events & Unique users in time window
    summary_stmt = (
        select(
            func.count(EventModel.id).label("total_events"),
            func.count(func.distinct(EventModel.user_id)).label("unique_users"),
        )
        .where(EventModel.timestamp >= start_time)
    )
    summary_result = await db.execute(summary_stmt)
    summary_row = summary_result.first()
    total_events = summary_row.total_events if summary_row else 0
    unique_users = summary_row.unique_users if summary_row else 0

    # 2. Event counts per type with percentage calculation
    type_stmt = (
        select(
            EventModel.event_type,
            func.count(EventModel.id).label("count"),
        )
        .where(EventModel.timestamp >= start_time)
        .group_by(EventModel.event_type)
        .order_by(desc("count"))
    )
    type_results = await db.execute(type_stmt)
    event_counts: List[EventTypeCount] = []
    for row in type_results:
        count = row.count
        pct = round((count / total_events * 100.0), 2) if total_events > 0 else 0.0
        event_counts.append(
            EventTypeCount(
                event_type=row.event_type,
                count=count,
                percentage=pct,
            )
        )

    # 3. Hourly trends (bucketed by hour - dialect aware for PostgreSQL & SQLite test runner)
    dialect_name = db.bind.dialect.name if db.bind else "postgresql"
    if dialect_name == "postgresql":
        hour_col = func.date_trunc("hour", EventModel.timestamp)
    else:
        hour_col = func.strftime("%Y-%m-%dT%H:00:00", EventModel.timestamp)

    trend_stmt = (
        select(
            hour_col.label("hour_bucket"),
            func.count(EventModel.id).label("count"),
        )
        .where(EventModel.timestamp >= start_time)
        .group_by(hour_col)
        .order_by(hour_col.asc())
    )
    trend_results = await db.execute(trend_stmt)
    hourly_trends: List[HourlyTrend] = []
    for row in trend_results:
        hour_val = row.hour_bucket
        hour_str = hour_val.isoformat() if hasattr(hour_val, "isoformat") else str(hour_val)
        hourly_trends.append(
            HourlyTrend(
                hour=hour_str,
                count=row.count,
            )
        )

    return AnalyticsResponse(
        time_range=TimeRange(start=start_time, end=now),
        total_events_24h=total_events,
        unique_users_24h=unique_users,
        event_counts_per_type=event_counts,
        hourly_trends=hourly_trends,
    )
