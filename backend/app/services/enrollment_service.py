"""
Business logic for enrollment and progress operations.
Uses the actual model field names from models/enrollment.py:
  - learner_id, progress, alert_dismissed, last_activity_at
Uses log_service.append_log() with LogEventType enum.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, LessonCompletion, ProgressStatus
from app.models.lesson import Lesson
from app.models.user import User
from app.services.log_service import append_log


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

def _now() -> datetime:
    return datetime.now(timezone.utc)


async def _get_published_course(db: AsyncSession, course_id: uuid.UUID) -> Course:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if course is None:
        raise ValueError("Course not found.")
    if course.status != CourseStatus.published:
        raise ValueError("Enrollment is only allowed for published courses.")
    return course


async def _get_owned_course(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> Course:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if course is None:
        raise ValueError("Course not found.")
    if course.instructor_id != instructor_id:
        raise PermissionError("Only the course owner can manage its learners.")
    return course


# ──────────────────────────────────────────────────────────────────────────────
# Single enroll
# ──────────────────────────────────────────────────────────────────────────────

async def enroll_learner(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    learner_id: uuid.UUID,
    actor_id: uuid.UUID,
) -> Enrollment:
    course = await _get_published_course(db, course_id)

    existing = await db.execute(
        select(Enrollment).where(
            Enrollment.learner_id == learner_id,
            Enrollment.course_id == course_id,
        )
    )
    if existing.scalar_one_or_none():
        raise ValueError("Learner is already enrolled in this course.")

    enrollment = Enrollment(
        learner_id=learner_id,
        course_id=course_id,
        progress=ProgressStatus.not_started,
        alert_dismissed=False,
    )
    db.add(enrollment)
    await append_log(
        db,
        event_type=LogEventType.enrollment_created,
        description=f"Learner {learner_id} enrolled in course '{course.title}'",
        actor_id=actor_id,
        course_id=course_id,
        metadata={"learner_id": str(learner_id)},
    )
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


# ──────────────────────────────────────────────────────────────────────────────
# Bulk enroll (goal 7)
# ──────────────────────────────────────────────────────────────────────────────

async def bulk_enroll(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    emails: list[str],
    actor_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> list[dict]:
    """
    Returns a list of dicts: {email, status, enrollment_id | None}
    status: "newly_enrolled" | "already_enrolled" | "unknown"
    Single transaction — all or nothing.
    """
    course = await _get_owned_course(
        db,
        course_id=course_id,
        instructor_id=instructor_id,
    )
    if course.status != CourseStatus.published:
        raise ValueError("Enrollment is only allowed for published courses.")

    # Resolve emails → users in one query
    users_result = await db.execute(
        select(User).where(User.email.in_(emails))
    )
    users_by_email: dict[str, User] = {u.email: u for u in users_result.scalars()}

    # Existing enrollments for this course
    known_ids = [u.id for u in users_by_email.values()]
    already_result = await db.execute(
        select(Enrollment.learner_id).where(
            Enrollment.course_id == course_id,
            Enrollment.learner_id.in_(known_ids),
        )
    )
    already_enrolled_ids: set[uuid.UUID] = set(already_result.scalars())

    results = []
    new_count = 0

    for email in emails:
        user = users_by_email.get(email)
        if user is None:
            results.append({"email": email, "status": "unknown", "enrollment_id": None})
            continue
        if user.id in already_enrolled_ids:
            results.append({"email": email, "status": "already_enrolled", "enrollment_id": None})
            continue

        enrollment = Enrollment(
            learner_id=user.id,
            course_id=course_id,
            progress=ProgressStatus.not_started,
            alert_dismissed=False,
        )
        db.add(enrollment)
        new_count += 1
        results.append({"email": email, "status": "newly_enrolled", "enrollment_id": enrollment.id})

    if new_count:
        await append_log(
            db,
            event_type=LogEventType.enrollment_bulk,
            description=f"Bulk enrolled {new_count} learners into '{course.title}'",
            actor_id=actor_id,
            course_id=course_id,
            metadata={"count": new_count},
        )

    await db.commit()
    return results


# ──────────────────────────────────────────────────────────────────────────────
# Mark lesson complete (goals 4 + 5)
# ──────────────────────────────────────────────────────────────────────────────

async def mark_lesson_complete(
    db: AsyncSession,
    *,
    enrollment_id: uuid.UUID,
    lesson_id: uuid.UUID,
    learner_id: uuid.UUID,
) -> Enrollment:
    # Load enrollment — ownership check
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.id == enrollment_id,
            Enrollment.learner_id == learner_id,
        )
    )
    enrollment = result.scalar_one_or_none()
    if enrollment is None:
        raise ValueError("Enrollment not found or access denied.")
    if enrollment.progress == ProgressStatus.completed:
        raise ValueError("Course is already completed.")

    # Idempotent — no-op if already done
    existing = await db.execute(
        select(LessonCompletion).where(
            LessonCompletion.enrollment_id == enrollment_id,
            LessonCompletion.lesson_id == lesson_id,
        )
    )
    if existing.scalar_one_or_none():
        return enrollment

    # Validate lesson belongs to this course
    lesson_result = await db.execute(
        select(Lesson).where(
            Lesson.id == lesson_id,
            Lesson.course_id == enrollment.course_id,
        )
    )
    if not lesson_result.scalar_one_or_none():
        raise ValueError("Lesson does not belong to the enrolled course.")

    # Insert completion
    db.add(LessonCompletion(enrollment_id=enrollment_id, lesson_id=lesson_id))

    # Update timestamps + re-arm inactivity alert (goal 10)
    now = _now()
    enrollment.last_activity_at = now
    enrollment.alert_dismissed = False   # clear dismiss so alert re-arms

    # Advance state machine: not_started → in_progress
    if enrollment.progress == ProgressStatus.not_started:
        enrollment.progress = ProgressStatus.in_progress

    # Count total lessons in course
    total: int = (
        await db.execute(
            select(func.count(Lesson.id)).where(Lesson.course_id == enrollment.course_id)
        )
    ).scalar_one()

    # Count existing completions (new one not yet flushed — add 1)
    done: int = (
        await db.execute(
            select(func.count(LessonCompletion.id)).where(
                LessonCompletion.enrollment_id == enrollment_id
            )
        )
    ).scalar_one() + 1

    if total > 0 and done >= total:
        enrollment.progress = ProgressStatus.completed
        enrollment.completed_at = now

    await append_log(
        db,
        event_type=LogEventType.progress_updated,
        description=f"Lesson {lesson_id} completed in enrollment {enrollment_id}",
        actor_id=learner_id,
        course_id=enrollment.course_id,
        metadata={"lesson_id": str(lesson_id), "new_progress": enrollment.progress.value},
    )
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


# ──────────────────────────────────────────────────────────────────────────────
# Get full course progress
# ──────────────────────────────────────────────────────────────────────────────

async def get_course_progress(
    db: AsyncSession,
    *,
    enrollment_id: uuid.UUID,
    learner_id: uuid.UUID,
) -> dict:
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.id == enrollment_id,
            Enrollment.learner_id == learner_id,
        )
    )
    enrollment = result.scalar_one_or_none()
    if enrollment is None:
        raise ValueError("Enrollment not found or access denied.")

    total: int = (
        await db.execute(
            select(func.count(Lesson.id)).where(Lesson.course_id == enrollment.course_id)
        )
    ).scalar_one()

    completions_result = await db.execute(
        select(LessonCompletion).where(LessonCompletion.enrollment_id == enrollment_id)
    )
    completions = list(completions_result.scalars())
    done = len(completions)
    pct = round(done / total * 100, 1) if total > 0 else 0.0

    return {
        "enrollment": enrollment,
        "total_lessons": total,
        "completed_lessons": done,
        "completion_percent": pct,
        "completions": completions,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Dismiss inactivity alert (goal 10)
# ──────────────────────────────────────────────────────────────────────────────

async def dismiss_alert(
    db: AsyncSession,
    *,
    enrollment_id: uuid.UUID,
    learner_id: uuid.UUID,
) -> Enrollment:
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.id == enrollment_id,
            Enrollment.learner_id == learner_id,
        )
    )
    enrollment = result.scalar_one_or_none()
    if enrollment is None:
        raise ValueError("Enrollment not found or access denied.")
    enrollment.alert_dismissed = True
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


# ──────────────────────────────────────────────────────────────────────────────
# Learner's enrollment list (goal 5)
# ──────────────────────────────────────────────────────────────────────────────

async def get_my_enrollments(
    db: AsyncSession,
    *,
    learner_id: uuid.UUID,
) -> list[Enrollment]:
    result = await db.execute(
        select(Enrollment)
        .where(Enrollment.learner_id == learner_id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    return list(result.scalars())


async def list_course_enrollments(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
    email_query: str | None = None,
) -> list[dict]:
    await _get_owned_course(
        db,
        course_id=course_id,
        instructor_id=instructor_id,
    )
    statement = (
        select(
            Enrollment,
            User.full_name.label("learner_name"),
            User.email.label("learner_email"),
        )
        .join(User, Enrollment.learner_id == User.id)
        .where(Enrollment.course_id == course_id)
    )
    if email_query and email_query.strip():
        statement = statement.where(User.email.ilike(f"%{email_query.strip()}%"))

    result = await db.execute(
        statement.order_by(Enrollment.enrolled_at.desc())
    )
    return [
        {
            "id": enrollment.id,
            "learner_id": enrollment.learner_id,
            "learner_name": learner_name,
            "learner_email": learner_email,
            "progress": enrollment.progress,
            "enrolled_at": enrollment.enrolled_at,
            "completed_at": enrollment.completed_at,
            "last_activity_at": enrollment.last_activity_at,
        }
        for enrollment, learner_name, learner_email in result.all()
    ]


async def remove_course_enrollment(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    enrollment_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    await _get_owned_course(
        db,
        course_id=course_id,
        instructor_id=instructor_id,
    )
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.id == enrollment_id,
            Enrollment.course_id == course_id,
        )
    )
    enrollment = result.scalar_one_or_none()
    if enrollment is None:
        raise ValueError("Enrollment not found in this course.")

    await append_log(
        db,
        event_type=LogEventType.enrollment_removed,
        description=f"Learner {enrollment.learner_id} removed from course {course_id}",
        actor_id=instructor_id,
        course_id=course_id,
        metadata={
            "learner_id": str(enrollment.learner_id),
            "enrollment_id": str(enrollment.id),
        },
    )
    await db.delete(enrollment)
    await db.commit()