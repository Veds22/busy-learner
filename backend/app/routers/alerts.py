"""
Inactivity alerts router — /api/alerts

GET  /api/alerts/me          → learner's own alerts
GET  /api/alerts/instructor  → all inactive learners across instructor's courses
"""
from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User, UserRole
from app.services.alert_service import get_instructor_alerts, get_learner_alerts

router = APIRouter(prefix="/api/alerts", tags=["alerts"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/me")
async def my_alerts(db: DbDep, current_user: CurrentUser) -> list[dict]:
    """
    Returns the calling learner's inactivity alerts.
    An alert fires when no lesson was completed in the last 14 days
    and the enrollment has not been dismissed.
    Instructors calling this will see an empty list (they're not learners).
    """
    if current_user.role != UserRole.learner:
        return []
    return await get_learner_alerts(db, learner_id=current_user.id)


@router.get("/instructor", dependencies=[Depends(require_instructor)])
async def instructor_alerts(db: DbDep, current_user: CurrentUser) -> list[dict]:
    """
    Returns all inactive learner enrollments across the calling instructor's courses.
    Sorted by least-recent activity first (most urgent at top).
    """
    return await get_instructor_alerts(db, instructor_id=current_user.id)