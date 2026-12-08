"""
Lesson CRUD + reorder service (goal 3).
Matches models/lesson.py: position (int), course_id, completions relationship.
Uses log_service.append_log() for every mutation.
"""
from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course
from app.models.lesson import Lesson
from app.services.log_service import append_log


# ──────────────────────────────────────────────────────────────────────────────
# Create
# ──────────────────────────────────────────────────────────────────────────────

async def create_lesson(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    title: str,
    content: str | None = None,
    position: int | None = None,
) -> Lesson:
    await _assert_owns_course(db, course_id, instructor_id)

    if position is None:
        # auto-assign next position
        max_pos: int = (
            await db.execute(
                select(func.coalesce(func.max(Lesson.position), 0)).where(
                    Lesson.course_id == course_id
                )
            )
        ).scalar_one()
        position = max_pos + 1

    lesson = Lesson(course_id=course_id, title=title, content=content, position=position)
    db.add(lesson)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.lesson_created,
        description=f"Lesson '{title}' added to course {course_id}",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson.id)},
    )
    await db.commit()
    await db.refresh(lesson)
    return lesson


# ──────────────────────────────────────────────────────────────────────────────
# Read
# ──────────────────────────────────────────────────────────────────────────────

async def get_lessons(
    db: AsyncSession,
    course_id: uuid.UUID,
) -> list[Lesson]:
    result = await db.execute(
        select(Lesson)
        .where(Lesson.course_id == course_id)
        .order_by(Lesson.position)
    )
    return list(result.scalars())


async def get_lesson(
    db: AsyncSession,
    lesson_id: uuid.UUID,
    course_id: uuid.UUID,
) -> Lesson | None:
    result = await db.execute(
        select(Lesson).where(Lesson.id == lesson_id, Lesson.course_id == course_id)
    )
    return result.scalar_one_or_none()


# ──────────────────────────────────────────────────────────────────────────────
# Update
# ──────────────────────────────────────────────────────────────────────────────

async def update_lesson(
    db: AsyncSession,
    *,
    lesson_id: uuid.UUID,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    title: str | None = None,
    content: str | None = None,
) -> Lesson:
    await _assert_owns_course(db, course_id, instructor_id)
    lesson = await _get_lesson_or_raise(db, lesson_id, course_id)

    if title is not None:
        lesson.title = title
    if content is not None:
        lesson.content = content

    await append_log(
        db,
        event_type=LogEventType.lesson_updated,
        description=f"Lesson '{lesson.title}' updated",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id)},
    )
    await db.commit()
    await db.refresh(lesson)
    return lesson


# ──────────────────────────────────────────────────────────────────────────────
# Delete
# ──────────────────────────────────────────────────────────────────────────────

async def delete_lesson(
    db: AsyncSession,
    *,
    lesson_id: uuid.UUID,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    await _assert_owns_course(db, course_id, instructor_id)
    lesson = await _get_lesson_or_raise(db, lesson_id, course_id)

    await append_log(
        db,
        event_type=LogEventType.lesson_deleted,
        description=f"Lesson '{lesson.title}' deleted from course {course_id}",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id)},
    )
    await db.delete(lesson)
    await db.commit()


# ──────────────────────────────────────────────────────────────────────────────
# Reorder (goal 3)
# ──────────────────────────────────────────────────────────────────────────────

async def reorder_lessons(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    lesson_ids: list[uuid.UUID],
) -> list[Lesson]:
    """
    Reassign position 1..N based on the supplied ordered list.
    All lesson IDs must belong to this course.
    """
    await _assert_owns_course(db, course_id, instructor_id)

    result = await db.execute(
        select(Lesson).where(Lesson.course_id == course_id)
    )
    lessons_by_id: dict[uuid.UUID, Lesson] = {l.id: l for l in result.scalars()}

    if set(lesson_ids) != set(lessons_by_id.keys()):
        raise ValueError("lesson_ids must contain exactly all lessons of this course.")

    for idx, lid in enumerate(lesson_ids, start=1):
        lessons_by_id[lid].position = idx

    await append_log(
        db,
        event_type=LogEventType.lesson_reordered,
        description=f"Lessons reordered for course {course_id}",
        actor_id=instructor_id,
        course_id=course_id,
    )
    await db.commit()

    return [lessons_by_id[lid] for lid in lesson_ids]


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

async def _assert_owns_course(
    db: AsyncSession,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if course is None:
        raise ValueError("Course not found.")
    if course.instructor_id != instructor_id:
        raise ValueError("Access denied — you do not own this course.")


async def _get_lesson_or_raise(
    db: AsyncSession,
    lesson_id: uuid.UUID,
    course_id: uuid.UUID,
) -> Lesson:
    result = await db.execute(
        select(Lesson).where(Lesson.id == lesson_id, Lesson.course_id == course_id)
    )
    lesson = result.scalar_one_or_none()
    if lesson is None:
        raise ValueError("Lesson not found in this course.")
    return lesson