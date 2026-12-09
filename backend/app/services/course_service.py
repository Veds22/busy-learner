"""
Course CRUD service (goals 1–3).
Handles create, read, update, status transitions, delete.
Uses log_service.append_log() for every mutating operation.
Matches models/course.py: CourseStatus, can_transition_to(), instructor_id.
"""
from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course, CourseStatus
from app.services.log_service import append_log


# ──────────────────────────────────────────────────────────────────────────────
# Create
# ──────────────────────────────────────────────────────────────────────────────

async def create_course(
    db: AsyncSession,
    *,
    title: str,
    description: str | None,
    category: str | None,
    instructor_id: uuid.UUID,
) -> Course:
    course = Course(
        title=title,
        description=description,
        category=category or "General",
        instructor_id=instructor_id,
        status=CourseStatus.draft,
    )
    db.add(course)
    await db.flush()  # get course.id before logging

    await append_log(
        db,
        event_type=LogEventType.course_created,
        description=f"Course '{title}' created",
        actor_id=instructor_id,
        course_id=course.id,
    )
    await db.commit()
    await db.refresh(course)
    return course


# ──────────────────────────────────────────────────────────────────────────────
# Read
# ──────────────────────────────────────────────────────────────────────────────

async def get_course(
    db: AsyncSession,
    course_id: uuid.UUID,
) -> Course | None:
    result = await db.execute(select(Course).where(Course.id == course_id))
    return result.scalar_one_or_none()


async def list_instructor_courses(
    db: AsyncSession,
    instructor_id: uuid.UUID,
) -> list[Course]:
    result = await db.execute(
        select(Course)
        .where(Course.instructor_id == instructor_id)
        .order_by(Course.created_at.desc())
    )
    return list(result.scalars())


# ──────────────────────────────────────────────────────────────────────────────
# Update
# ──────────────────────────────────────────────────────────────────────────────

async def update_course(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    title: str | None = None,
    description: str | None = None,
    category: str | None = None,
) -> Course:
    course = await _owned_course(db, course_id, instructor_id)

    if title is not None:
        course.title = title
    if description is not None:
        course.description = description
    if category is not None:
        course.category = category

    await append_log(
        db,
        event_type=LogEventType.course_updated,
        description=f"Course '{course.title}' updated",
        actor_id=instructor_id,
        course_id=course_id,
    )
    await db.commit()
    await db.refresh(course)
    return course


# ──────────────────────────────────────────────────────────────────────────────
# Status transitions (goal 2)
# ──────────────────────────────────────────────────────────────────────────────

_STATUS_TO_EVENT: dict[CourseStatus, LogEventType] = {
    CourseStatus.published: LogEventType.course_published,
    CourseStatus.archived:  LogEventType.course_archived,
    CourseStatus.draft:     LogEventType.course_restored,
}

async def transition_course_status(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    new_status: CourseStatus,
) -> Course:
    course = await _owned_course(db, course_id, instructor_id)

    if not course.status.can_transition_to(new_status):
        raise ValueError(
            f"Cannot transition course from '{course.status.value}' to '{new_status.value}'."
        )

    course.status = new_status
    event = _STATUS_TO_EVENT.get(new_status, LogEventType.course_updated)
    await append_log(
        db,
        event_type=event,
        description=f"Course '{course.title}' status → {new_status.value}",
        actor_id=instructor_id,
        course_id=course_id,
    )
    await db.commit()
    await db.refresh(course)
    return course


# ──────────────────────────────────────────────────────────────────────────────
# Delete (draft only)
# ──────────────────────────────────────────────────────────────────────────────

async def delete_course(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    course = await _owned_course(db, course_id, instructor_id)
    if course.status != CourseStatus.draft:
        raise ValueError("Only draft courses can be deleted.")
    await db.delete(course)
    await db.commit()


# ──────────────────────────────────────────────────────────────────────────────
# Internal helper
# ──────────────────────────────────────────────────────────────────────────────

async def _owned_course(
    db: AsyncSession,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> Course:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if course is None:
        raise ValueError("Course not found.")
    if course.instructor_id != instructor_id:
        raise ValueError("Access denied — you do not own this course.")
    return course