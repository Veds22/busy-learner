"""
Activity log router — GET /api/activity-log
Read-only. Instructor-only.
Uses LogEventType enum and field names from models/activity_log.py.
"""
from __future__ import annotations

import math
import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.activity_log import ActivityLog, LogEventType
from app.models.course import Course
from app.models.user import User

router = APIRouter(prefix="/api/activity-log", tags=["activity-log"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/", dependencies=[Depends(require_instructor)])
async def list_activity_log(
    db: DbDep,
    current_user: CurrentUser,
    course_id: Optional[uuid.UUID] = Query(None, description="Filter by course"),
    actor_id: Optional[uuid.UUID] = Query(None, description="Filter by actor"),
    event_type: Optional[LogEventType] = Query(None, description="Filter by event type"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
) -> dict:
    """
    Paginated, filterable activity log. Newest first.
    Instructor-only. Shows activity associated with courses owned by the instructor.
    No write endpoints — log is append-only.
    """
    stmt = (
        select(ActivityLog, User.full_name.label("actor_name"))
        .outerjoin(User, ActivityLog.actor_id == User.id)
        .join(Course, ActivityLog.course_id == Course.id)
        .where(Course.instructor_id == current_user.id)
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