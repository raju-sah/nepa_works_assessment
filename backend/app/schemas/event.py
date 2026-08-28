import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class EventCreate(BaseModel):
    """
    Validation schema for creating a new user activity event (POST /api/events).
    """
    id: Optional[uuid.UUID] = Field(
        default=None,
        description="Optional unique UUIDv4 identifier. Server generates one if omitted."
    )
    user_id: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Non-empty identifier of the user (e.g., usr_10293)"
    )
    event_type: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Type of activity event (e.g., user_login, page_view, purchase)"
    )
    payload: Dict[str, Any] = Field(
        default_factory=dict,
        description="JSON dictionary with dynamic event metadata"
    )
    timestamp: Optional[datetime] = Field(
        default=None,
        description="Timezone-aware ISO-8601 timestamp. Defaults to UTC current time."
    )

    model_config = {
        "extra": "forbid"
    }

    @field_validator("user_id", "event_type")
    @classmethod
    def validate_non_blank(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or only whitespace")
        return stripped

    @field_validator("timestamp", mode="after")
    @classmethod
    def ensure_utc_timezone(cls, v: Optional[datetime]) -> datetime:
        if v is None:
            return datetime.now(timezone.utc)
        if v.tzinfo is None:
            # Assume UTC if naive datetime provided
            return v.replace(tzinfo=timezone.utc)
        # Normalize timezone to UTC
        return v.astimezone(timezone.utc)


class EventResponse(BaseModel):
    """
    Response schema for a single persisted event.
    """
    id: uuid.UUID
    user_id: str
    event_type: str
    payload: Dict[str, Any]
    timestamp: datetime

    model_config = {
        "from_attributes": True
    }


class PaginationMetadata(BaseModel):
    """
    Pagination metadata for list responses.
    """
    page: int
    limit: int
    total: int
    total_pages: int
    has_next: bool
    has_prev: bool


class PaginatedEventsResponse(BaseModel):
    """
    Response schema for paginated event queries (GET /api/events).
    """
    data: List[EventResponse]
    pagination: PaginationMetadata


class EventTypeCount(BaseModel):
    """
    Aggregated event counts and percentage breakdown.
    """
    event_type: str
    count: int
    percentage: float


class HourlyTrend(BaseModel):
    """
    Hourly bucket count for time-series trend analysis.
    """
    hour: str
    count: int


class TimeRange(BaseModel):
    """
    Start and end bounds of an analytics window.
    """
    start: datetime
    end: datetime


class AnalyticsResponse(BaseModel):
    """
    Response schema for aggregate analytics (GET /api/events/analytics).
    """
    time_range: TimeRange
    total_events_24h: int
    unique_users_24h: int
    event_counts_per_type: List[EventTypeCount]
    hourly_trends: List[HourlyTrend]


class RFC7807Error(BaseModel):
    """
    Standardized problem details (RFC 7807) for error responses.
    """
    type: str
    title: str
    status: int
    detail: str
    instance: Optional[str] = None
    error: Optional[str] = None
    details: Optional[Any] = None
