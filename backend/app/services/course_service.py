"""Business logic for courses and lessons.

Responsibilities:
- CRUD with ownership checks
- State machine enforcement (via model method)
- Lesson position management (1-based, dense, reorder)
- Activity log writes
- Count aggregation for frontend display
"""

import uuid
from math import ceil
from typing import Literal, Optional

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, LessonCompletion
from app.models.lesson import Lesson
from app.models.user import User
from app.schemas.course import (
    CourseCreate,
    CourseListItem,
    CourseOut,
    CourseUpdate,
    LessonCreate,
    LessonOut,
    LessonUpdate,
    PaginatedCourses,
)
from app.services.log_service import append_log


# ── helpers ──────────────────────────────────────────────────────────────────

async def _lesson_count(db: AsyncSession, course_id: uuid.UUID) -> int:
    result = await db.execute(
        select(func.count()).where(Lesson.course_id == course_id)
    )
    return result.scalar_one()


async def _enrolled_count(db: AsyncSession, course_id: uuid.UUID) -> int:
    result = await db.execute(
        select(func.count()).where(Enrollment.course_id == course_id)
    )
    return result.scalar_one()


async def _completion_count(db: AsyncSession, course_id: uuid.UUID) -> int:
    """Number of enrollments with progress = completed."""
    from app.models.enrollment import ProgressStatus
    result = await db.execute(
        select(func.count()).where(
            Enrollment.course_id == course_id,
            Enrollment.progress == ProgressStatus.completed,
        )
    )
    return result.scalar_one()


async def _next_position(db: AsyncSession, course_id: uuid.UUID) -> int:
    result = await db.execute(
        select(func.max(Lesson.position)).where(Lesson.course_id == course_id)
    )
    max_pos = result.scalar_one()
    return (max_pos or 0) + 1


def _course_to_out(course: Course, lc: int, ec: int, cc: int) -> CourseOut:
    return CourseOut(
        id=course.id,
        instructor_id=course.instructor_id,
        title=course.title,
        description=course.description or "",
        category=course.category,
        status=course.status,
        created_at=course.created_at,
        updated_at=course.updated_at,
        lesson_count=lc,
        enrolled_count=ec,
        completion_count=cc,
    )


# ── Course CRUD ───────────────────────────────────────────────────────────────

async def create_course(
    db: AsyncSession,
    *,
    instructor: User,
    data: CourseCreate,
) -> CourseOut:
    course = Course(
        instructor_id=instructor.id,
        title=data.title,
        description=data.description,
        category=data.category,
        status=CourseStatus.draft,
    )
    db.add(course)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.course_created,
        description=f"Course '{course.title}' created as draft",
        actor_id=instructor.id,
        course_id=course.id,
    )
    return _course_to_out(course, 0, 0, 0)


async def get_course_or_404(db: AsyncSession, course_id: uuid.UUID) -> Course:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if course is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Course not found")
    return course


async def get_course_detail(
    db: AsyncSession,
    course_id: uuid.UUID,
    *,
    require_instructor_id: Optional[uuid.UUID] = None,
) -> CourseOut:
    course = await get_course_or_404(db, course_id)
    if require_instructor_id and course.instructor_id != require_instructor_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not your course")

    lc = await _lesson_count(db, course_id)
    ec = await _enrolled_count(db, course_id)
    cc = await _completion_count(db, course_id)
    return _course_to_out(course, lc, ec, cc)


async def update_course(
    db: AsyncSession,
    course_id: uuid.UUID,
    data: CourseUpdate,
    *,
    instructor: User,
) -> CourseOut:
    course = await get_course_or_404(db, course_id)
    if course.instructor_id != instructor.id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not your course")

    if data.title is not None:
        course.title = data.title
    if data.description is not None:
        course.description = data.description
    if data.category is not None:
        course.category = data.category

    db.add(course)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.course_updated,
        description=f"Course '{course.title}' updated",
        actor_id=instructor.id,
        course_id=course.id,
    )
    lc = await _lesson_count(db, course_id)
    ec = await _enrolled_count(db, course_id)
    cc = await _completion_count(db, course_id)
    return _course_to_out(course, lc, ec, cc)


async def change_course_status(
    db: AsyncSession,
    course_id: uuid.UUID,
    new_status: CourseStatus,
    *,
    instructor: User,
) -> CourseOut:
    course = await get_course_or_404(db, course_id)
    if course.instructor_id != instructor.id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not your course")

    if not course.status.can_transition_to(new_status):
        from fastapi import HTTPException
        raise HTTPException(
            status_code=422,
            detail=f"Cannot transition from '{course.status}' to '{new_status}'",
        )

    # Publishing requires at least 1 lesson
    if new_status == CourseStatus.published:
        lc = await _lesson_count(db, course_id)
        if lc == 0:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=422,
                detail="Add at least one lesson before publishing",
            )

    old_status = course.status
    course.status = new_status
    db.add(course)
    await db.flush()

    event_map = {
        CourseStatus.published: LogEventType.course_published,
        CourseStatus.archived: LogEventType.course_archived,
        CourseStatus.draft: LogEventType.course_restored,
    }
    await append_log(
        db,
        event_type=event_map[new_status],
        description=f"Course '{course.title}' status changed: {old_status} → {new_status}",
        actor_id=instructor.id,
        course_id=course.id,
        metadata={"old_status": old_status.value, "new_status": new_status.value},
    )
    lc = await _lesson_count(db, course_id)
    ec = await _enrolled_count(db, course_id)
    cc = await _completion_count(db, course_id)
    return _course_to_out(course, lc, ec, cc)


async def delete_course(
    db: AsyncSession,
    course_id: uuid.UUID,
    *,
    instructor: User,
) -> None:
    course = await get_course_or_404(db, course_id)
    if course.instructor_id != instructor.id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not your course")
    if course.status == CourseStatus.published:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=422,
            detail="Archive the course before deleting it",
        )

    # Log before delete so course_id FK is still valid
    await append_log(
        db,
        event_type=LogEventType.course_archived,
        description=f"Course '{course.title}' deleted",
        actor_id=instructor.id,
        course_id=course.id,
    )
    await db.delete(course)
    await db.flush()


# ── Course listing (discover + manage) ───────────────────────────────────────

async def list_courses(
    db: AsyncSession,
    *,
    viewer: User,
    # filters
    status_filter: Optional[CourseStatus] = None,
    search: Optional[str] = None,
    category: Optional[str] = None,
    # sorting
    sort: Literal["newest", "oldest", "title", "popular"] = "newest",
    # pagination
    page: int = 1,
    page_size: int = 12,
    # scope
    instructor_only: bool = False,   # True → only return viewer's own courses
) -> PaginatedCourses:
    from app.models.user import User as UserModel
    from app.models.enrollment import ProgressStatus

    # Base query
    q = select(Course)

    if instructor_only:
        q = q.where(Course.instructor_id == viewer.id)
    else:
        # Learners / discover: only published + own drafts
        from app.models.user import UserRole
        if viewer.role == UserRole.learner:
            q = q.where(Course.status == CourseStatus.published)
        # instructors see all statuses (filtered below if status_filter given)

    if status_filter is not None:
        q = q.where(Course.status == status_filter)

    if search:
        pattern = f"%{search.lower()}%"
        q = q.where(
            func.lower(Course.title).contains(search.lower())
            | func.lower(Course.description).contains(search.lower())
        )

    if category:
        q = q.where(Course.category == category)

    # Count total before pagination
    count_q = select(func.count()).select_from(q.subquery())
    total = (await db.execute(count_q)).scalar_one()

    # Sorting
    if sort == "newest":
        q = q.order_by(Course.created_at.desc())
    elif sort == "oldest":
        q = q.order_by(Course.created_at.asc())
    elif sort == "title":
        q = q.order_by(Course.title.asc())
    # "popular" handled below after fetching (needs enrolled_count)

    q = q.offset((page - 1) * page_size).limit(page_size)
    courses = (await db.execute(q)).scalars().all()

    # Gather instructor names, counts
    instructor_ids = list({c.instructor_id for c in courses})
    inst_result = await db.execute(
        select(UserModel).where(UserModel.id.in_(instructor_ids))
    )
    inst_map = {u.id: u.full_name for u in inst_result.scalars().all()}

    # Enrolled count per course
    enrolled_rows = await db.execute(
        select(Enrollment.course_id, func.count().label("n"))
        .where(Enrollment.course_id.in_([c.id for c in courses]))
        .group_by(Enrollment.course_id)
    )
    enrolled_map: dict[uuid.UUID, int] = {r.course_id: r.n for r in enrolled_rows}

    # Lesson count per course
    lesson_rows = await db.execute(
        select(Lesson.course_id, func.count().label("n"))
        .where(Lesson.course_id.in_([c.id for c in courses]))
        .group_by(Lesson.course_id)
    )
    lesson_map: dict[uuid.UUID, int] = {r.course_id: r.n for r in lesson_rows}

    # Viewer's enrollments for these courses
    enr_result = await db.execute(
        select(Enrollment).where(
            Enrollment.learner_id == viewer.id,
            Enrollment.course_id.in_([c.id for c in courses]),
        )
    )
    enr_by_course: dict[uuid.UUID, Enrollment] = {
        e.course_id: e for e in enr_result.scalars().all()
    }

    # Viewer's lesson completions for these courses
    done_rows = await db.execute(
        select(LessonCompletion.lesson_id, Lesson.course_id)
        .join(Lesson, LessonCompletion.lesson_id == Lesson.id)
        .join(Enrollment, LessonCompletion.enrollment_id == Enrollment.id)
        .where(
            Enrollment.learner_id == viewer.id,
            Lesson.course_id.in_([c.id for c in courses]),
        )
    )
    done_count: dict[uuid.UUID, int] = {}
    for row in done_rows:
        done_count[row.course_id] = done_count.get(row.course_id, 0) + 1

    items: list[CourseListItem] = []
    for c in courses:
        enr = enr_by_course.get(c.id)
        items.append(
            CourseListItem(
                id=c.id,
                instructor_id=c.instructor_id,
                instructor_name=inst_map.get(c.instructor_id, "Unknown"),
                title=c.title,
                description=c.description or "",
                category=c.category,
                status=c.status,
                created_at=c.created_at,
                updated_at=c.updated_at,
                lesson_count=lesson_map.get(c.id, 0),
                enrolled_count=enrolled_map.get(c.id, 0),
                progress=enr.progress.value if enr else None,
                lessons_done=done_count.get(c.id, 0),
                last_activity_at=enr.last_activity_at if enr else None,
            )
        )

    if sort == "popular":
        items.sort(key=lambda x: x.enrolled_count, reverse=True)

    return PaginatedCourses(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=ceil(total / page_size) if total else 1,
    )


# ── Lesson CRUD ───────────────────────────────────────────────────────────────

async def _assert_owns_course(
    db: AsyncSession, course_id: uuid.UUID, instructor: User
) -> Course:
    course = await get_course_or_404(db, course_id)
    if course.instructor_id != instructor.id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not your course")
    return course


async def create_lesson(
    db: AsyncSession,
    course_id: uuid.UUID,
    data: LessonCreate,
    *,
    instructor: User,
) -> LessonOut:
    await _assert_owns_course(db, course_id, instructor)

    pos = data.position if data.position else await _next_position(db, course_id)

    # Shift existing lessons if inserting in the middle
    if data.position:
        await db.execute(
            update(Lesson)
            .where(Lesson.course_id == course_id, Lesson.position >= pos)
            .values(position=Lesson.position + 1)
        )

    lesson = Lesson(
        course_id=course_id,
        title=data.title,
        content=data.content,
        position=pos,
    )
    db.add(lesson)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.lesson_created,
        description=f"Lesson '{lesson.title}' added to course",
        actor_id=instructor.id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson.id), "position": pos},
    )
    return LessonOut.model_validate(lesson)


async def list_lessons(
    db: AsyncSession,
    course_id: uuid.UUID,
) -> list[LessonOut]:
    """Return lessons ordered by position. Accessible to enrolled learners too."""
    result = await db.execute(
        select(Lesson)
        .where(Lesson.course_id == course_id)
        .order_by(Lesson.position)
    )
    return [LessonOut.model_validate(l) for l in result.scalars().all()]


async def get_lesson_or_404(
    db: AsyncSession, course_id: uuid.UUID, lesson_id: uuid.UUID
) -> Lesson:
    result = await db.execute(
        select(Lesson).where(
            Lesson.id == lesson_id, Lesson.course_id == course_id
        )
    )
    lesson = result.scalar_one_or_none()
    if lesson is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson


async def update_lesson(
    db: AsyncSession,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    data: LessonUpdate,
    *,
    instructor: User,
) -> LessonOut:
    await _assert_owns_course(db, course_id, instructor)
    lesson = await get_lesson_or_404(db, course_id, lesson_id)

    if data.title is not None:
        lesson.title = data.title
    if data.content is not None:
        lesson.content = data.content

    db.add(lesson)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.lesson_updated,
        description=f"Lesson '{lesson.title}' updated",
        actor_id=instructor.id,
        course_id=course_id,
    )
    return LessonOut.model_validate(lesson)


async def reorder_lesson(
    db: AsyncSession,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    new_position: int,
    *,
    instructor: User,
) -> list[LessonOut]:
    """Move a lesson to new_position and compact positions of remaining lessons."""
    await _assert_owns_course(db, course_id, instructor)
    lesson = await get_lesson_or_404(db, course_id, lesson_id)

    old_pos = lesson.position
    if old_pos == new_position:
        return await list_lessons(db, course_id)

    # Fetch all siblings
    result = await db.execute(
        select(Lesson)
        .where(Lesson.course_id == course_id)
        .order_by(Lesson.position)
    )
    all_lessons: list[Lesson] = list(result.scalars().all())
    total = len(all_lessons)
    new_position = max(1, min(new_position, total))

    # Remove lesson from list, re-insert at target
    all_lessons = [l for l in all_lessons if l.id != lesson_id]
    all_lessons.insert(new_position - 1, lesson)

    # Reassign sequential positions
    for i, l in enumerate(all_lessons, start=1):
        if l.position != i:
            l.position = i
            db.add(l)

    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.lesson_reordered,
        description=f"Lesson '{lesson.title}' moved {old_pos} → {new_position}",
        actor_id=instructor.id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id), "old": old_pos, "new": new_position},
    )
    return await list_lessons(db, course_id)


async def delete_lesson(
    db: AsyncSession,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    *,
    instructor: User,
) -> None:
    await _assert_owns_course(db, course_id, instructor)
    lesson = await get_lesson_or_404(db, course_id, lesson_id)
    lesson_title = lesson.title

    await db.delete(lesson)
    await db.flush()

    # Compact positions
    result = await db.execute(
        select(Lesson)
        .where(Lesson.course_id == course_id)
        .order_by(Lesson.position)
    )
    for i, l in enumerate(result.scalars().all(), start=1):
        if l.position != i:
            l.position = i
            db.add(l)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.lesson_deleted,
        description=f"Lesson '{lesson_title}' deleted from course",
        actor_id=instructor.id,
        course_id=course_id,
        metadata={"lesson_id": str(lesson_id)},
    )