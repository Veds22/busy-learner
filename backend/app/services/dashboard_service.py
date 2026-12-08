"""
Dashboard service (goal 8).
Headline stats + 8-week completions chart using date_trunc SQL.
Instructor sees their own courses; query is scoped by instructor_id.
No new tables — pure aggregation.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, LessonCompletion, ProgressStatus
from app.models.lesson import Lesson


async def get_instructor_dashboard(
    db: AsyncSession,
    instructor_id: uuid.UUID,
) -> dict:
    """
    Returns:
      - total_courses, published_courses, draft_courses, archived_courses
      - total_enrollments, total_completions, active_learners
      - overall_completion_rate
      - weekly_completions: list of {week, completions} for last 8 weeks
    """
    # --- Course counts ---
    course_rows = (
        await db.execute(
            select(Course.status, func.count(Course.id).label("cnt"))
            .where(Course.instructor_id == instructor_id)
            .group_by(Course.status)
        )
    ).all()

    course_counts = {row.status: row.cnt for row in course_rows}
    total_courses = sum(course_counts.values())
    published_courses = course_counts.get(CourseStatus.published, 0)
    draft_courses = course_counts.get(CourseStatus.draft, 0)
    archived_courses = course_counts.get(CourseStatus.archived, 0)

    # Course ID list for scoping enrollment queries
    course_ids_result = await db.execute(
        select(Course.id).where(Course.instructor_id == instructor_id)
    )
    course_id_list = list(course_ids_result.scalars())

    if not course_id_list:
        return {
            "total_courses": 0,
            "published_courses": 0,
            "draft_courses": 0,
            "archived_courses": 0,
            "total_enrollments": 0,
            "total_completions": 0,
            "active_learners": 0,
            "overall_completion_rate": 0.0,
            "weekly_completions": _empty_weeks(),
        }

    # --- Enrollment headline stats ---
    enrollment_status_rows = (
        await db.execute(
            select(Enrollment.progress, func.count(Enrollment.id).label("cnt"))
            .where(Enrollment.course_id.in_(course_id_list))
            .group_by(Enrollment.progress)
        )
    ).all()

    enrollment_counts = {row.progress: row.cnt for row in enrollment_status_rows}
    total_enrollments = sum(enrollment_counts.values())
    total_completions = enrollment_counts.get(ProgressStatus.completed, 0)
    active_learners = enrollment_counts.get(ProgressStatus.in_progress, 0)
    overall_completion_rate = (
        round(total_completions / total_enrollments * 100, 1)
        if total_enrollments else 0.0
    )

    # --- 8-week completions chart (date_trunc) ---
    eight_weeks_ago = datetime.now(timezone.utc) - timedelta(weeks=8)
    weekly_rows = (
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
        for row in weekly_rows
    ]

    return {
        "total_courses": total_courses,
        "published_courses": published_courses,
        "draft_courses": draft_courses,
        "archived_courses": archived_courses,
        "total_enrollments": total_enrollments,
        "total_completions": total_completions,
        "active_learners": active_learners,
        "overall_completion_rate": overall_completion_rate,
        "weekly_completions": chart,
    }


async def get_learner_dashboard(
    db: AsyncSession,
    learner_id: uuid.UUID,
) -> dict:
    """
    Learner view: enrolled courses, progress, recent completions.
    """
    enrollment_rows = (
        await db.execute(
            select(Enrollment, Course.title.label("course_title"))
            .join(Course, Enrollment.course_id == Course.id)
            .where(Enrollment.learner_id == learner_id)
            .order_by(Enrollment.enrolled_at.desc())
        )
    ).all()

    total_enrolled = len(enrollment_rows)
    completed_count = sum(
        1 for e, _ in enrollment_rows if e.progress == ProgressStatus.completed
    )
    in_progress_count = sum(
        1 for e, _ in enrollment_rows if e.progress == ProgressStatus.in_progress
    )

    enrollments_out = []
    for enrollment, course_title in enrollment_rows:
        # Count lessons for each course
        total_lessons: int = (
            await db.execute(
                select(func.count(Lesson.id)).where(
                    Lesson.course_id == enrollment.course_id
                )
            )
        ).scalar_one()

        done: int = (
            await db.execute(
                select(func.count(LessonCompletion.id)).where(
                    LessonCompletion.enrollment_id == enrollment.id
                )
            )
        ).scalar_one()

        pct = round(done / total_lessons * 100, 1) if total_lessons > 0 else 0.0
        enrollments_out.append({
            "enrollment_id": str(enrollment.id),
            "course_id": str(enrollment.course_id),
            "course_title": course_title,
            "progress": enrollment.progress.value,
            "completion_percent": pct,
            "completed_lessons": done,
            "total_lessons": total_lessons,
            "enrolled_at": enrollment.enrolled_at.isoformat(),
            "completed_at": enrollment.completed_at.isoformat() if enrollment.completed_at else None,
            "last_activity_at": enrollment.last_activity_at.isoformat() if enrollment.last_activity_at else None,
        })

    return {
        "total_enrolled": total_enrolled,
        "completed": completed_count,
        "in_progress": in_progress_count,
        "enrollments": enrollments_out,
    }


def _empty_weeks() -> list:
    """Return 8 zero-entry weeks so the chart always has data."""
    now = datetime.now(timezone.utc)
    result = []
    for i in range(7, -1, -1):
        week_start = now - timedelta(weeks=i)
        # round to Monday
        week_start = week_start - timedelta(days=week_start.weekday())
        result.append({"week": week_start.date().isoformat(), "completions": 0})
    return result