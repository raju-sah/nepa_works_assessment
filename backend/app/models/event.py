import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, Index, String, JSON, Uuid
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class EventModel(Base):
    """
    SQLAlchemy ORM Model representing an ingested user activity event.
    
    Fields:
      - id: Unique UUIDv4 identifier
      - user_id: Identifier of the user triggering the event (indexed)
      - event_type: Classification string e.g. user_login, page_view (indexed)
      - payload: Dynamic JSON metadata (stored as JSONB in PostgreSQL)
      - timestamp: Timezone-aware timestamp (TIMESTAMPTZ) in UTC (indexed DESC)
    """
    __tablename__ = "events"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True).with_variant(PG_UUID(as_uuid=True), "postgresql"),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    user_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )
    event_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )
    payload: Mapped[dict] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False,
        default=dict,
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )

    __table_args__ = (
        Index("idx_events_timestamp_desc", timestamp.desc()),
        Index("idx_events_type_timestamp", event_type, timestamp.desc()),
        Index("idx_events_user_timestamp", user_id, timestamp.desc()),
        Index("idx_events_payload_gin", payload, postgresql_using="gin"),
    )

    def to_dict(self) -> dict:
        """Serialize model to a dictionary with ISO-8601 UTC timestamp string."""
        return {
            "id": str(self.id),
            "user_id": self.user_id,
            "event_type": self.event_type,
            "payload": self.payload,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
        }
