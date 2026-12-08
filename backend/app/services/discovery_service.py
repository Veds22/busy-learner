"""
Course discovery service — server-side search, filter, sort, paginate (goal 6).
Uses field names from models/course.py, models/enrollment.py, models/lesson.py.
The router delegates all query logic here.
"""
from __future__ import annotations

import math
import uuid
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment
from app.models.lesson import Lesson
from app.models.user import User, UserRole


async def list_courses(
    db: AsyncSession,
    *,
    q: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    instructor_id: Optional[uuid.UUID] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
    caller_role: Optional[UserRole] = None,
) -> dict:
    """
    Returns paginated course list.
    - Learners / unauthenticated: published only.
    - Instructors: all statuses; can filter by status param.
    """
    is_instructor = caller_role == UserRole.instructor

    # ── Subqueries ────────────────────────────────────────────────────────────
    enroll_sq = (
        select(
            Enrollment.course_id,
            func.count(Enrollment.id).label("enrollment_count"),
        )
        .group_by(Enrollment.course_id)
        .subquery()
    )
    lesson_sq = (
        select(
            Lesson.course_id,
            func.count(Lesson.id).label("lesson_count"),
        )
        .group_by(Lesson.course_id)
        .subquery()
    )

    # ── Base query ────────────────────────────────────────────────────────────
    stmt = (
        select(
            Course,
            User.full_name.label("instructor_name"),
            func.coalesce(enroll_sq.c.enrollment_count, 0).label("enrollment_count"),
            func.coalesce(lesson_sq.c.lesson_count, 0).label("lesson_count"),
        )
        .join(User, Course.instructor_id == User.id)
        .outerjoin(enroll_sq, Course.id == enroll_sq.c.course_id)
        .outerjoin(lesson_sq, Course.id == lesson_sq.c.course_id)
    )

    # ── Filters ───────────────────────────────────────────────────────────────
    if not is_instructor:
        stmt = stmt.where(Course.status == CourseStatus.published)
    elif status:
        try:
            stmt = stmt.where(Course.status == CourseStatus(status))
        except ValueError:
            pass  # ignore unknown status strings

    if category:
        stmt = stmt.where(Course.category == category)

    if instructor_id:
        stmt = stmt.where(Course.instructor_id == instructor_id)

    if q:
        term = f"%{q}%"
        stmt = stmt.where(
            Course.title.ilike(term) | Course.description.ilike(term)
        )

    # ── Count ─────────────────────────────────────────────────────────────────
    total: int = (
        await db.execute(select(func.count()).select_from(stmt.subquery()))
    ).scalar_one()

    # ── Sort ──────────────────────────────────────────────────────────────────
    sort_map = {
        "title": Course.title,
        "created_at": Course.created_at,
        "enrollment_count": enroll_sq.c.enrollment_count,
    }
    sort_col = sort_map.get(sort_by, Course.created_at)
    stmt = stmt.order_by(
        sort_col.desc().nullslast() if order == "desc" else sort_col.asc().nullsfirst()
    )

    # ── Paginate ──────────────────────────────────────────────────────────────
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    rows = (await db.execute(stmt)).all()

    items = [
        {
            "id": str(course.id),
            "title": course.title,
            "description": course.description,
            "category": course.category,
            "status": course.status.value,
            "instructor_id": str(course.instructor_id),
            "instructor_name": instructor_name,
            "enrollment_count": enrollment_count,
            "lesson_count": lesson_count,
            "created_at": course.created_at.isoformat(),
        }
        for course, instructor_name, enrollment_count, lesson_count in rows
    ]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
        "items": items,
    }