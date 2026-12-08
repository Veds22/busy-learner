"""
Stats router — /api/stats
Additional feature B: per-course and per-instructor aggregation.
Instructor-only. No new tables — pure aggregation queries.
"""
from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User
from app.services import stats_service

router = APIRouter(prefix="/api/stats", tags=["stats"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get(
    "/courses/{course_id}",
    dependencies=[Depends(require_instructor)],
)
async def course_stats(
    course_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> dict:
    """
    Headline stats + 8-week weekly completions chart for one course.
    Only the course's owner can view.
    """
    try:
        return await stats_service.get_course_stats(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))


@router.get(
    "/me",
    dependencies=[Depends(require_instructor)],
)
async def instructor_stats(
    db: DbDep,
    current_user: CurrentUser,
) -> dict:
    """
    Aggregate stats across all courses owned by the calling instructor.
    """
    return await stats_service.get_instructor_stats(
        db,
        instructor_id=current_user.id,
    )