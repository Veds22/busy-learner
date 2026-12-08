"""
Streaming CSV export of course progress (goal 7).
Uses learner_id and progress field names from models/enrollment.py.
No temp file — rows yielded directly into StreamingResponse.
"""
from __future__ import annotations

import csv
import io
import uuid
from typing import AsyncGenerator

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enrollment import Enrollment, LessonCompletion
from app.models.lesson import Lesson
from app.models.user import User


async def generate_course_progress_csv(
    db: AsyncSession,
    course_id: uuid.UUID,
) -> AsyncGenerator[str, None]:
    """
    Async generator — yields CSV rows as strings.
    Use with FastAPI StreamingResponse(media_type="text/csv").
    """
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "learner_email",
        "learner_name",
        "enrolled_at",
        "progress",
        "completed_lessons",
        "total_lessons",
        "completion_percent",
        "completed_at",
    ])
    yield buf.getvalue()

    # Total lessons for the course (single query)
    total_lessons: int = (
        await db.execute(
            select(func.count(Lesson.id)).where(Lesson.course_id == course_id)
        )
    ).scalar_one()

    # Pull enrollments with user info joined
    rows = (
        await db.execute(
            select(Enrollment, User)
            .join(User, Enrollment.learner_id == User.id)
            .where(Enrollment.course_id == course_id)
            .order_by(Enrollment.enrolled_at)
        )
    ).all()

    for enrollment, user in rows:
        completed: int = (
            await db.execute(
                select(func.count(LessonCompletion.id)).where(
                    LessonCompletion.enrollment_id == enrollment.id
                )
            )
        ).scalar_one()

        pct = round(completed / total_lessons * 100, 1) if total_lessons > 0 else 0.0

        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            user.email,
            user.full_name,
            enrollment.enrolled_at.isoformat(),
            enrollment.progress.value,
            completed,
            total_lessons,
            pct,
            enrollment.completed_at.isoformat() if enrollment.completed_at else "",
        ])
        yield buf.getvalue()