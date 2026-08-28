"""create events table with timestamptz and jsonb gin index

Revision ID: 001_create_events
Revises: 
Create Date: 2026-08-28 14:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '001_create_events'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create events table
    op.create_table(
        'events',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('event_type', sa.String(length=100), nullable=False),
        sa.Column('payload', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=False, server_default=sa.text('now()')),
    )

    # Create indexes for optimal querying, sorting and JSON search
    op.create_index('ix_events_id', 'events', ['id'], unique=False)
    op.create_index('ix_events_user_id', 'events', ['user_id'], unique=False)
    op.create_index('ix_events_event_type', 'events', ['event_type'], unique=False)
    op.create_index('ix_events_timestamp', 'events', ['timestamp'], unique=False)
    
    # Composite & GIN indexes
    op.create_index('idx_events_timestamp_desc', 'events', [sa.text('timestamp DESC')])
    op.create_index('idx_events_type_timestamp', 'events', ['event_type', sa.text('timestamp DESC')])
    op.create_index('idx_events_user_timestamp', 'events', ['user_id', sa.text('timestamp DESC')])
    op.create_index('idx_events_payload_gin', 'events', ['payload'], postgresql_using='gin')


def downgrade() -> None:
    op.drop_index('idx_events_payload_gin', table_name='events')
    op.drop_index('idx_events_user_timestamp', table_name='events')
    op.drop_index('idx_events_type_timestamp', table_name='events')
    op.drop_index('idx_events_timestamp_desc', table_name='events')
    op.drop_index('ix_events_timestamp', table_name='events')
    op.drop_index('ix_events_event_type', table_name='events')
    op.drop_index('ix_events_user_id', table_name='events')
    op.drop_index('ix_events_id', table_name='events')
    op.drop_table('events')
