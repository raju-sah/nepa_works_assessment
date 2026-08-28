import math
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy import String, and_, cast, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.websocket import manager
from app.config import get_settings
from app.core.rate_limit import limiter
from app.database import get_db
from app.models.event import EventModel
from app.schemas.event import (
    EventCreate,
    EventResponse,
    PaginatedEventsResponse,
    PaginationMetadata,
    RFC7807Error,
)

settings = get_settings()
router = APIRouter(prefix="/api/events", tags=["Events"])


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest a new user activity event",
    responses={
        422: {"model": RFC7807Error, "description": "Validation Error"},
        429: {"model": RFC7807Error, "description": "Rate Limit Exceeded"},
        503: {"model": RFC7807Error, "description": "Database Connection Error"},
    }
)
@limiter.limit(f"{settings.RATE_LIMIT_PER_MINUTE}/minute")
async def create_event(
    request: Request,
    response: Response,
    event_in: EventCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    Ingest and validate a new user activity event, persist to PostgreSQL,
    and broadcast in real-time to active WebSocket dashboard clients.
    """
    # Assign UUID if not provided
    event_id = event_in.id or uuid.uuid4()

    # Check for existing event if client provided a specific ID (idempotency support)
    if event_in.id:
        existing = await db.get(EventModel, event_id)
        if existing:
            return existing

    new_event = EventModel(
        id=event_id,
        user_id=event_in.user_id,
        event_type=event_in.event_type,
        payload=event_in.payload,
        timestamp=event_in.timestamp,
    )

    db.add(new_event)
    await db.commit()
    await db.refresh(new_event)

    # Broadcast to real-time WebSocket clients
    event_dict = new_event.to_dict()
    await manager.broadcast_event(event_dict)

    return new_event


@router.get(
    "",
    response_model=PaginatedEventsResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve events with pagination, filtering, and payload search",
    responses={
        422: {"model": RFC7807Error, "description": "Validation Error"},
        429: {"model": RFC7807Error, "description": "Rate Limit Exceeded"},
        503: {"model": RFC7807Error, "description": "Database Connection Error"},
    }
)
@limiter.limit(f"{settings.RATE_LIMIT_PER_MINUTE}/minute")
async def get_events(
    request: Request,
    response: Response,
    page: int = Query(1, ge=1, description="Page number starting from 1"),
    limit: int = Query(20, ge=1, le=100, description="Items per page (max 100)"),
    event_type: Optional[str] = Query(None, description="Filter by event type (single or comma-separated)"),
    start_date: Optional[datetime] = Query(None, description="Filter events after this ISO 8601 UTC timestamp"),
    end_date: Optional[datetime] = Query(None, description="Filter events before this ISO 8601 UTC timestamp"),
    search: Optional[str] = Query(None, description="Search keyword in user_id or payload content"),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve paginated events with optional filtering by event type,
    date range (TIMESTAMPTZ bounds), and substring text search within JSONB payload.
    """
    conditions = []

    # Filter: Event Type (supports comma-separated list or single type)
    if event_type:
        types = [t.strip() for t in event_type.split(",") if t.strip()]
        if len(types) == 1:
            conditions.append(EventModel.event_type == types[0])
        elif len(types) > 1:
            conditions.append(EventModel.event_type.in_(types))

    # Filter: Date Range
    if start_date:
        conditions.append(EventModel.timestamp >= start_date)
    if end_date:
        conditions.append(EventModel.timestamp <= end_date)

    # Filter: Substring Search inside user_id, event_type or JSONB payload
    if search:
        search_pattern = f"%{search.strip()}%"
        conditions.append(
            or_(
                EventModel.user_id.ilike(search_pattern),
                EventModel.event_type.ilike(search_pattern),
                cast(EventModel.payload, String).ilike(search_pattern),
            )
        )

    where_clause = and_(*conditions) if conditions else True

    # Count total matching records
    count_stmt = select(func.count()).select_from(EventModel).where(where_clause)
    total_result = await db.execute(count_stmt)
    total = total_result.scalar_one() or 0

    # Calculate pagination metadata
    total_pages = max(1, math.ceil(total / limit))
    offset = (page - 1) * limit

    # Fetch paginated slice ordered by timestamp DESC
    query = (
        select(EventModel)
        .where(where_clause)
        .order_by(EventModel.timestamp.desc())
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    events = result.scalars().all()

    return PaginatedEventsResponse(
        data=events,
        pagination=PaginationMetadata(
            page=page,
            limit=limit,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_prev=page > 1,
        ),
    )
