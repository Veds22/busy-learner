"""
Stats service (goal 4 — additional feature B).
Two stat sets:
  - per_course: enrollment count, completion rate, lesson count, avg progress
  - per_instructor: total courses, total enrollments, total completions
Uses date_trunc for 8-week completion chart (same as dashboard).
No new tables — pure aggregation on existing ones.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, LessonCompletion, ProgressStatus
from app.models.lesson import Lesson
from app.models.user import User


# ──────────────────────────────────────────────────────────────────────────────
# Per-course stats
# ──────────────────────────────────────────────────────────────────────────────

async def get_course_stats(
    db: AsyncSession,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> dict:
    """
    Returns headline stats + 8-week weekly completions chart for one course.
    Raises ValueError if course not found or not owned by instructor.
    """
    # Ownership check
    course_result = await db.execute(
        select(Course).where(Course.id == course_id)
    )
    course = course_result.scalar_one_or_none()
    if not course:
        raise ValueError("Course not found.")
    if course.instructor_id != instructor_id:
        raise ValueError("Access denied.")

    # Total lessons
    total_lessons: int = (
        await db.execute(
            select(func.count(Lesson.id)).where(Lesson.course_id == course_id)
        )
    ).scalar_one()

    # Enrollment counts by progress status
    enrollment_counts = (
        await db.execute(
            select(Enrollment.progress, func.count(Enrollment.id).label("cnt"))
            .where(Enrollment.course_id == course_id)
            .group_by(Enrollment.progress)
        )
    ).all()

    counts_by_status = {row.progress: row.cnt for row in enrollment_counts}
    total_enrollments = sum(counts_by_status.values())
    completed = counts_by_status.get(ProgressStatus.completed, 0)
    in_progress = counts_by_status.get(ProgressStatus.in_progress, 0)
    not_started = counts_by_status.get(ProgressStatus.not_started, 0)
    completion_rate = round(completed / total_enrollments * 100, 1) if total_enrollments else 0.0

    # 8-week weekly completions chart using date_trunc
    eight_weeks_ago = datetime.now(timezone.utc) - timedelta(weeks=8)
    weekly_completions = (
        await db.execute(
            select(
                func.date_trunc("week", LessonCompletion.completed_at).label("week"),
                func.count(LessonCompletion.id).label("completions"),
            )
            .join(Enrollment, LessonCompletion.enrollment_id == Enrollment.id)
            .where(
                Enrollment.course_id == course_id,
                LessonCompletion.completed_at >= eight_weeks_ago,
            )
            .group_by(text("week"))
            .order_by(text("week"))
        )
    ).all()

    chart = [
        {"week": row.week.date().isoformat(), "completions": row.completions}
        for row in weekly_completions
    ]

    return {
        "course_id": str(course_id),
        "title": course.title,
        "status": course.status.value,
        "total_lessons": total_lessons,
        "total_enrollments": total_enrollments,
        "not_started": not_started,
        "in_progress": in_progress,
        "completed": completed,
        "completion_rate": completion_rate,
        "weekly_completions": chart,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Per-instructor stats
# ──────────────────────────────────────────────────────────────────────────────

async def get_instructor_stats(
    db: AsyncSession,
    instructor_id: uuid.UUID,
) -> dict:
    """
    Returns aggregate stats across all courses owned by this instructor.
    """
    # All course IDs for this instructor
    course_ids_result = await db.execute(
        select(Course.id, Course.title, Course.status)
        .where(Course.instructor_id == instructor_id)
    )
    courses = course_ids_result.all()
    course_id_list = [c.id for c in courses]

    total_courses = len(course_id_list)
    published = sum(1 for c in courses if c.status == CourseStatus.published)

    if not course_id_list:
        return {
            "instructor_id": str(instructor_id),
            "total_courses": 0,
            "published_courses": 0,
            "total_enrollments": 0,
            "total_completions": 0,
            "overall_completion_rate": 0.0,
            "weekly_completions": [],
        }

    # Enrollment totals
    total_enrollments: int = (
        await db.execute(
            select(func.count(Enrollment.id)).where(
                Enrollment.course_id.in_(course_id_list)
            )
        )
    ).scalar_one()

    total_completions: int = (
        await db.execute(
            select(func.count(Enrollment.id)).where(
                Enrollment.course_id.in_(course_id_list),
                Enrollment.progress == ProgressStatus.completed,
            )
        )
    ).scalar_one()

    overall_rate = (
        round(total_completions / total_enrollments * 100, 1)
        if total_enrollments else 0.0
    )

    # 8-week weekly lesson completions across all instructor courses
    eight_weeks_ago = datetime.now(timezone.utc) - timedelta(weeks=8)
    weekly_completions = (
        await db.execute(
            select(
                func.date_trunc("week", LessonCompletion.completed_at).label("week"),
                func.count(LessonCompletion.id).label("completions"),
            )
            .join(Enrollment, LessonCompletion.enrollment_id == Enrollment.id)
            .where(
                Enrollment.course_id.in_(course_id_list),
                LessonCompletion.completed_at >= eight_weeks_ago,
            )
            .group_by(text("week"))
            .order_by(text("week"))
        )
    ).all()

    chart = [
        {"week": row.week.date().isoformat(), "completions": row.completions}
        for row in weekly_completions
    ]

    return {
        "instructor_id": str(instructor_id),
        "total_courses": total_courses,
        "published_courses": published,
        "total_enrollments": total_enrollments,
        "total_completions": total_completions,
        "overall_completion_rate": overall_rate,
        "weekly_completions": chart,
    }