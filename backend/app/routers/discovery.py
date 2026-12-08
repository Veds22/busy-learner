"""
Course discovery — GET /api/courses/
Server-side search, filter, sort, paginate (goal 6).
Auth is optional — learners/anon see only published; instructors see all.
Query logic lives in services/discovery_service.py.
"""
from __future__ import annotations

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user
from app.dependencies.db import get_db
from app.models.user import User
from app.services.discovery_service import list_courses

router = APIRouter(prefix="/api/courses", tags=["discovery"])

DbDep = Annotated[AsyncSession, Depends(get_db)]


async def _optional_user(
    current_user: Optional[User] = Depends(get_current_user),
) -> Optional[User]:
    """Auth is optional for catalogue browsing."""
    return current_user


@router.get("/")
async def list_courses_route(
    db: DbDep,
    current_user: Annotated[Optional[User], Depends(_optional_user)] = None,
    # Search
    q: Optional[str] = Query(None, description="Search title / description"),
    # Filters
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None, description="draft | published | archived (instructor only)"),
    instructor_id: Optional[uuid.UUID] = Query(None),
    # Sort
    sort_by: str = Query("created_at", description="title | created_at | enrollment_count"),
    order: str = Query("desc", description="asc | desc"),
    # Pagination
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> dict:
    """
    Course catalogue. All filtering is server-side.
    Learners / unauthenticated users always see published courses only.
    Instructors may filter by any status.
    """
    return await list_courses(
        db,
        q=q,
        category=category,
        status=status,
        instructor_id=instructor_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
        caller_role=current_user.role if current_user else None,
    )