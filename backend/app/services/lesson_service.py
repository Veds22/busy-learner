"""
Lesson CRUD + reorder service (goal 3).
Matches models/lesson.py: position (int), course_id, completions relationship.
Uses log_service.append_log() for every mutation.
"""
from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course
from app.models.lesson_external_resource import LessonExternalResource
from app.models.lesson import Lesson
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_resource import LessonResource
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

    lessons = await get_lessons(db, course_id)
    if position is not None and not 1 <= position <= len(lessons) + 1:
        raise ValueError(f"Position must be between 1 and {len(lessons) + 1}.")

    position = len(lessons) + 1 if position is None else position
    for index, existing_lesson in enumerate(lessons, start=1):
        existing_lesson.position = index
    for existing_lesson in lessons[position - 1:]:
        existing_lesson.position += 1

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
        .order_by(Lesson.position, Lesson.created_at, Lesson.id)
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


async def get_lesson_bookmark(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
) -> bool:
    await _get_lesson_or_raise(db, lesson_id, course_id)
    result = await db.execute(
        select(LessonBookmark).where(
            LessonBookmark.user_id == user_id,
            LessonBookmark.lesson_id == lesson_id,
        )
    )
    return result.scalar_one_or_none() is not None


async def save_lesson_bookmark(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
) -> bool:
    await _get_lesson_or_raise(db, lesson_id, course_id)
    result = await db.execute(
        select(LessonBookmark).where(
            LessonBookmark.user_id == user_id,
            LessonBookmark.lesson_id == lesson_id,
        )
    )
    if result.scalar_one_or_none() is None:
        db.add(LessonBookmark(user_id=user_id, lesson_id=lesson_id))
        await db.commit()
    return True


async def remove_lesson_bookmark(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
) -> bool:
    await _get_lesson_or_raise(db, lesson_id, course_id)
    result = await db.execute(
        select(LessonBookmark).where(
            LessonBookmark.user_id == user_id,
            LessonBookmark.lesson_id == lesson_id,
        )
    )
    bookmark = result.scalar_one_or_none()
    if bookmark is not None:
        await db.delete(bookmark)
        await db.commit()
    return False


async def get_lesson_resources(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
) -> list[dict[str, Any]]:
    await _get_lesson_or_raise(db, lesson_id, course_id)
    files_result = await db.execute(
        select(LessonResource)
        .where(LessonResource.lesson_id == lesson_id)
        .order_by(LessonResource.created_at, LessonResource.id)
    )
    links_result = await db.execute(
        select(LessonExternalResource)
        .where(LessonExternalResource.lesson_id == lesson_id)
        .order_by(LessonExternalResource.created_at, LessonExternalResource.id)
    )
    files = [
        {
            "id": resource.id,
            "lesson_id": resource.lesson_id,
            "kind": "file",
            "title": resource.file_name,
            "url": None,
            "file_name": resource.file_name,
            "content_type": resource.content_type,
            "size_bytes": resource.size_bytes,
            "created_at": resource.created_at,
        }
        for resource in files_result.scalars()
    ]
    links = [
        {
            "id": resource.id,
            "lesson_id": resource.lesson_id,
            "kind": "link",
            "title": resource.title,
            "url": resource.url,
            "file_name": None,
            "content_type": None,
            "size_bytes": None,
            "created_at": resource.created_at,
        }
        for resource in links_result.scalars()
    ]
    return sorted(files + links, key=lambda resource: resource["created_at"])


async def get_lesson_resource(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    resource_id: uuid.UUID,
) -> LessonResource | None:
    result = await db.execute(
        select(LessonResource)
        .join(Lesson, Lesson.id == LessonResource.lesson_id)
        .where(
            Lesson.course_id == course_id,
            Lesson.id == lesson_id,
            LessonResource.id == resource_id,
        )
    )
    return result.scalar_one_or_none()


async def create_lesson_resource(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    instructor_id: uuid.UUID,
    file_name: str,
    content_type: str,
    data: bytes,
) -> LessonResource:
    await _assert_owns_course(db, course_id, instructor_id)
    await _get_lesson_or_raise(db, lesson_id, course_id)

    resource = LessonResource(
        lesson_id=lesson_id,
        file_name=file_name,
        content_type=content_type,
        size_bytes=len(data),
        data=data,
    )
    db.add(resource)
    await db.flush()
    await append_log(
        db,
        event_type=LogEventType.lesson_updated,
        description=f"Resource '{file_name}' added to lesson {lesson_id}",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id), "resource_id": str(resource.id)},
    )
    await db.commit()
    await db.refresh(resource)
    return resource


async def create_lesson_external_resource(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    instructor_id: uuid.UUID,
    title: str,
    url: str,
) -> LessonExternalResource:
    await _assert_owns_course(db, course_id, instructor_id)
    await _get_lesson_or_raise(db, lesson_id, course_id)

    resource = LessonExternalResource(lesson_id=lesson_id, title=title, url=url)
    db.add(resource)
    await db.flush()
    await append_log(
        db,
        event_type=LogEventType.lesson_updated,
        description=f"External resource '{title}' added to lesson {lesson_id}",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id), "resource_id": str(resource.id)},
    )
    await db.commit()
    await db.refresh(resource)
    return resource


async def delete_lesson_resource(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    resource_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    await _assert_owns_course(db, course_id, instructor_id)
    await _get_lesson_or_raise(db, lesson_id, course_id)
    result = await db.execute(
        select(LessonResource).where(
            LessonResource.id == resource_id,
            LessonResource.lesson_id == lesson_id,
        )
    )
    resource = result.scalar_one_or_none()
    is_file = resource is not None
    if resource is None:
        result = await db.execute(
            select(LessonExternalResource).where(
                LessonExternalResource.id == resource_id,
                LessonExternalResource.lesson_id == lesson_id,
            )
        )
        resource = result.scalar_one_or_none()
    if resource is None:
        raise ValueError("Resource not found in this lesson.")

    await append_log(
        db,
        event_type=LogEventType.lesson_updated,
        description=(
            f"Resource '{resource.file_name if is_file else resource.title}' "
            f"removed from lesson {lesson_id}"
        ),
        actor_id=instructor_id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id), "resource_id": str(resource_id)},
    )
    await db.delete(resource)
    await db.commit()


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