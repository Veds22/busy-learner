"""
Activity log read service (goal 9).
Writes are handled by log_service.append_log() called inside other services.
This module handles reads only — the log is immutable.
Uses field names from models/activity_log.py:
  - event_type (LogEventType enum)
  - description
  - extra_data
"""
from __future__ import annotations

import math
import uuid
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import ActivityLog, LogEventType
from app.models.user import User


async def list_activity_log(
    db: AsyncSession,
    *,
    course_id: Optional[uuid.UUID] = None,
    actor_id: Optional[uuid.UUID] = None,
    event_type: Optional[LogEventType] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """
    Return a paginated slice of the activity log, newest first.
    All filters are optional.
    """
    stmt = (
        select(ActivityLog, User.full_name.label("actor_name"))
        .outerjoin(User, ActivityLog.actor_id == User.id)
    )

    if course_id:
        stmt = stmt.where(ActivityLog.course_id == course_id)
    if actor_id:
        stmt = stmt.where(ActivityLog.actor_id == actor_id)
    if event_type:
        stmt = stmt.where(ActivityLog.event_type == event_type)

    total: int = (
        await db.execute(select(func.count()).select_from(stmt.subquery()))
    ).scalar_one()

    offset = (page - 1) * page_size
    stmt = stmt.order_by(ActivityLog.created_at.desc()).offset(offset).limit(page_size)

    rows = (await db.execute(stmt)).all()

    items = [
        {
            "id": str(log.id),
            "actor_id": str(log.actor_id) if log.actor_id else None,
            "actor_name": actor_name or "deleted user",
            "course_id": str(log.course_id) if log.course_id else None,
            "event_type": log.event_type.value,
            "description": log.description,
            "extra_data": log.extra_data,
            "created_at": log.created_at.isoformat(),
        }
        for log, actor_name in rows
    ]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
        "items": items,
    }