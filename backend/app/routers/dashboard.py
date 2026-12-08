"""
Dashboard router — /api/dashboard
Returns role-appropriate stats.
  - Instructor: headline course/enrollment metrics + 8-week chart
  - Learner: enrolled courses + progress summary
"""
from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user
from app.dependencies.db import get_db
from app.models.user import User, UserRole
from app.services.dashboard_service import get_instructor_dashboard, get_learner_dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/")
async def dashboard(db: DbDep, current_user: CurrentUser) -> dict:
    """
    Returns dashboard data scoped to the calling user's role.
    Instructors get course/enrollment stats + 8-week completion chart.
    Learners get their enrolled courses with progress.
    """
    if current_user.role == UserRole.instructor:
        return await get_instructor_dashboard(db, instructor_id=current_user.id)
    else:
        return await get_learner_dashboard(db, learner_id=current_user.id)