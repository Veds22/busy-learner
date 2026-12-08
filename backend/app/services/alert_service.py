"""
Inactivity alert service (goal 10).

Alert logic (computed on query, no background job):
  An enrollment fires an alert when ALL of these hold:
    - progress is NOT completed  (no alert for finished courses)
    - last_activity_at < now() - 14 days  (or last_activity_at IS NULL and
      enrolled_at < now() - 14 days)
    - alert_dismissed is FALSE
      (dismiss clears on next lesson completion via enrollment_service)

The dismiss endpoint sets alert_dismissed = True.
On the next lesson completion, alert_dismissed is reset to False so the
alert can re-appear if the learner goes dormant again.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course
from app.models.enrollment import Enrollment, ProgressStatus

INACTIVITY_DAYS = 14


def _cutoff() -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=INACTIVITY_DAYS)


async def get_learner_alerts(
    db: AsyncSession,
    learner_id: uuid.UUID,
) -> list[dict]:
    """
    Returns enrollments that have triggered an inactivity alert for a learner.
    """
    cutoff = _cutoff()

    stmt = (
        select(Enrollment, Course.title.label("course_title"))
        .join(Course, Enrollment.course_id == Course.id)
        .where(
            Enrollment.learner_id == learner_id,
            Enrollment.progress != ProgressStatus.completed,
            Enrollment.alert_dismissed.is_(False),
            or_(
                # Has had activity but it was > 14 days ago
                and_(
                    Enrollment.last_activity_at.isnot(None),
                    Enrollment.last_activity_at < cutoff,
                ),
                # Never had activity and enrolled > 14 days ago
                and_(
                    Enrollment.last_activity_at.is_(None),
                    Enrollment.enrolled_at < cutoff,
                ),
            ),
        )
        .order_by(Enrollment.enrolled_at.desc())
    )

    rows = (await db.execute(stmt)).all()

    alerts = []
    for enrollment, course_title in rows:
        last_active = enrollment.last_activity_at or enrollment.enrolled_at
        days_inactive = (datetime.now(timezone.utc) - last_active).days
        alerts.append({
            "enrollment_id": str(enrollment.id),
            "course_id": str(enrollment.course_id),
            "course_title": course_title,
            "progress": enrollment.progress.value,
            "days_inactive": days_inactive,
            "last_activity_at": last_active.isoformat(),
        })

    return alerts


async def get_instructor_alerts(
    db: AsyncSession,
    instructor_id: uuid.UUID,
) -> list[dict]:
    """
    Returns all inactive learner enrollments across the instructor's courses.
    Useful for the instructor dashboard to identify at-risk learners.
    """
    cutoff = _cutoff()

    stmt = (
        select(
            Enrollment,
            Course.title.label("course_title"),
        )
        .join(Course, Enrollment.course_id == Course.id)
        .where(
            Course.instructor_id == instructor_id,
            Enrollment.progress != ProgressStatus.completed,
            or_(
                and_(
                    Enrollment.last_activity_at.isnot(None),
                    Enrollment.last_activity_at < cutoff,
                ),
                and_(
                    Enrollment.last_activity_at.is_(None),
                    Enrollment.enrolled_at < cutoff,
                ),
            ),
        )
        .order_by(Enrollment.last_activity_at.asc().nullsfirst())
    )

    rows = (await db.execute(stmt)).all()

    alerts = []
    for enrollment, course_title in rows:
        last_active = enrollment.last_activity_at or enrollment.enrolled_at
        days_inactive = (datetime.now(timezone.utc) - last_active).days
        alerts.append({
            "enrollment_id": str(enrollment.id),
            "learner_id": str(enrollment.learner_id),
            "course_id": str(enrollment.course_id),
            "course_title": course_title,
            "progress": enrollment.progress.value,
            "days_inactive": days_inactive,
            "alert_dismissed": enrollment.alert_dismissed,
            "last_activity_at": last_active.isoformat(),
        })

    return alerts