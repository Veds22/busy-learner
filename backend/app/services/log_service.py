"""Append-only activity log helper.

Always INSERT; never UPDATE or DELETE rows in the activity_log table.
"""

import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import ActivityLog, LogEventType


async def append_log(
    db: AsyncSession,
    *,
    event_type: LogEventType,
    description: str,
    actor_id: uuid.UUID | None = None,
    course_id: uuid.UUID | None = None,
    metadata: dict[str, Any] | None = None,
) -> ActivityLog:
    """Create and flush a single activity log entry.

    Uses flush() so the row gets its id/created_at before the calling
    service commits the outer transaction.
    """
    import json

    entry = ActivityLog(
        actor_id=actor_id,
        course_id=course_id,
        event_type=event_type,
        description=description,
        extra_data=json.dumps(metadata) if metadata else None,
    )
    db.add(entry)
    await db.flush()
    return entry